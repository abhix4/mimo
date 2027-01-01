// Single-threaded TinyASR C API, adapted from the upstream WebAssembly demo.
// See /dictation-licenses.txt for the Apache 2.0 and Silero MIT licenses.
import { Transcript, type SpeechEvent } from './transcript';

const base = 'https://raw.githubusercontent.com/dkaraush/tinyasr/c2e03f26442ab2e4b9e14c3919a85eede2f86d84/';
const files = {
  'web/tinyasr.wasm': { size: 885977, hash: '/q9nT4W2b/gCQzl/PBDxA9Xu+S/64ndJBgHqRa8usOc=' },
  'models/en-ru-uk.tzf.gz': { size: 33400935, hash: 'UhXU5skLnBGfEmeGLYODO6W26pwoxd9Ovv5CZeJvL1M=' },
  'models/silero_vad.onnx.gz': { size: 1936861, hash: 'T0/QlPfQWoUtA3xcGQyR/SwLhwR/T3iNpjrXMi5/vBM=' },
};

// The pinned byte counts work even when the CDN omits Content-Length.
const total = Object.values(files).reduce((sum, file) => sum + file.size, 0);
let loaded = 0;
let lastPercent = -1;
let downloading = false;
function progress(bytes: number) {
  loaded += bytes;
  const percent = Math.floor(100 * loaded / total);
  if (downloading && percent !== lastPercent) {
    lastPercent = percent;
    self.postMessage({ type: 'progress', percent });
  }
}

async function download(url: string, size: number) {
  downloading = true;
  progress(0);
  const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!response.ok || !response.body) throw new Error('Download failed');
  const reader = response.body.getReader();
  const bytes = new Uint8Array(size);
  let offset = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes.set(value, offset);
    offset += value.byteLength;
    progress(value.byteLength);
  }
  if (offset !== size) throw new Error('Incomplete speech asset');
  return bytes.buffer;
}

async function asset(path: keyof typeof files) {
  const url = base + path;
  // Private browsing and storage quotas can disable the optional cache.
  const cache = await self.caches?.open('mimo-dictation-v1').catch(() => undefined);
  const cached = await cache?.match(url).catch(() => undefined);
  const bytes = cached ? await cached.arrayBuffer() : await download(url, files[path].size);
  if (cached) progress(bytes.byteLength);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  if (btoa(String.fromCharCode(...hash)) !== files[path].hash) {
    await cache?.delete(url);
    throw new Error('Invalid speech asset');
  }
  if (!cached) await cache?.put(url, new Response(bytes)).catch(() => {});
  if (!path.endsWith('.gz')) return bytes;
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

interface Engine {
  memory: WebAssembly.Memory;
  tinyasr_alloc(length: number): number;
  tinyasr_dealloc(pointer: number, length: number): void;
  tinyasr_load(model: number, size: number, vad: number, vadSize: number, err: number, capacity: number): number;
  tinyasr_clock(): number;
  tinyasr_session_new(model: number, lang: number, time: number, beam: number, flags: number, err: number, size: number): number;
  tinyasr_session_push(session: number, pcm: number, length: number): number;
  tinyasr_session_finish(session: number): number;
}

// One worker owns one session. Terminating it also releases the model and
// WebAssembly memory on completion, cancellation or startup failure.
let engine: Engine;
let session: number;
const transcript = new Transcript();

function copy(bytes: ArrayBuffer) {
  const ptr = engine.tinyasr_alloc(bytes.byteLength);
  new Uint8Array(engine.memory.buffer, ptr, bytes.byteLength).set(new Uint8Array(bytes));
  return ptr;
}

async function init() {
  const [wasm, model, vad] = await Promise.all([
    asset('web/tinyasr.wasm'), asset('models/en-ru-uk.tzf.gz'), asset('models/silero_vad.onnx.gz'),
  ]);
  const { instance } = await WebAssembly.instantiate(wasm, { env: { now: () => performance.now() / 1000 } });
  engine = instance.exports as unknown as Engine;
  const err = engine.tinyasr_alloc(512);
  const weights = copy(model), detector = copy(vad);
  const models = engine.tinyasr_load(weights, model.byteLength, detector, vad.byteLength, err, 512);
  engine.tinyasr_dealloc(weights, model.byteLength);
  engine.tinyasr_dealloc(detector, vad.byteLength);
  if (!models) throw new Error('Cannot load English model');
  const english = copy(new TextEncoder().encode('en\0').buffer);
  session = engine.tinyasr_session_new(models, english, engine.tinyasr_clock(), 1, 0, err, 512);
  if (!session) throw new Error('Cannot start transcription');
}

function readEvents(ptr: number): SpeechEvent[] {
  const memory = new Uint8Array(engine.memory.buffer);
  const end = memory.indexOf(0, ptr);
  if (!ptr || end < 0) throw new Error('Invalid recognition result');
  return JSON.parse(new TextDecoder().decode(memory.subarray(ptr, end)));
}

self.onmessage = async ({ data }: MessageEvent<Float32Array | 'init' | 'finish'>) => {
  try {
    if (data === 'init') {
      await init();
      self.postMessage({ type: 'ready' });
    } else if (data === 'finish') {
      const events = readEvents(engine.tinyasr_session_finish(session));
      self.postMessage({ type: 'done', text: transcript.update(events) });
    } else {
      const pcm = copy(data.buffer as ArrayBuffer);
      const events = readEvents(engine.tinyasr_session_push(session, pcm, data.length));
      engine.tinyasr_dealloc(pcm, data.byteLength);
      if (events.length) self.postMessage({ type: 'text', text: transcript.update(events) });
    }
  } catch {
    self.postMessage({ type: 'error' });
  }
};
