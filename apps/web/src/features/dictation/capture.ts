import workletUrl from './pcm.worklet.js?url&no-inline';

export type Phase = 'ready' | 'loading' | 'permission' | 'listening' | 'finishing' | 'review';
interface Callbacks {
  phase: (step: Phase) => void;
  text: (text: string) => void;
  error: (message: string) => void;
}

export function startCapture(ui: Callbacks) {
  const worker = new Worker(new URL('./tinyasr.worker.ts', import.meta.url), { type: 'module' });
  let audio: AudioContext | undefined;
  let stream: MediaStream | undefined;
  let node: AudioWorkletNode | undefined;
  let disposed = false;
  let stopping = false;
  let timer: number;

  function releaseMic() {
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', visibilityChanged);
    releaseMic();
    node?.disconnect();
    void audio?.close();
    audio = undefined;
    worker.terminate();
  }

  function fail(message: string) {
    if (disposed) return;
    dispose();
    ui.error(message);
  }

  function stop() {
    if (disposed || stopping || !node) return;
    stopping = true;
    releaseMic();
    ui.phase('finishing');
    node.port.postMessage('flush');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => fail('Dictation took too long. Please try again.'), 30000);
  }

  function visibilityChanged() {
    if (!document.hidden) return;
    if (node) stop();
    else fail('Dictation paused. Start again when you’re ready.');
  }

  async function listen() {
    ui.phase('permission');
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Permission may resolve after the dialog was dismissed.
      if (disposed) {
        mic.getTracks().forEach(track => track.stop());
        return;
      }
      stream = mic;
      const context = audio!;
      node = new AudioWorkletNode(context, 'dictation-pcm', { channelCount: 1, channelCountMode: 'explicit' });
      node.onprocessorerror = () => fail('Microphone interrupted. Please try again.');
      node.port.onmessage = ({ data }) => {
        if (!disposed) worker.postMessage(data, data === 'finish' ? [] : [data.buffer]);
      };
      context.createMediaStreamSource(mic).connect(node).connect(context.destination);
      mic.getAudioTracks()[0].onended = stop;
      ui.phase('listening');
    } catch (err) {
      fail(err instanceof DOMException && err.name === 'NotAllowedError'
        ? 'Allow microphone access in your browser settings to dictate.'
        : 'Couldn’t start the microphone. Check your device and try again.');
    }
  }

  const unavailable = () => fail('Couldn’t load English dictation. Check your connection and try again.');
  worker.onerror = () => node ? fail('Dictation was interrupted.') : unavailable();
  worker.onmessage = ({ data }) => {
    if (disposed) return;
    if (data.type === 'ready') {
      window.clearTimeout(timer);
      void listen();
    } else if (data.type === 'text') ui.text(data.text);
    else if (data.type === 'done') {
      if (!data.text) return fail('No speech detected. Try speaking a little closer to the mic.');
      dispose();
      ui.text(data.text);
      ui.phase('review');
    } else if (node) fail('Couldn’t finish dictation. Please try again.');
    else unavailable();
  };

  ui.phase('loading');
  document.addEventListener('visibilitychange', visibilityChanged);
  timer = window.setTimeout(unavailable, 120000);
  try {
    // Resume in the click handler for browsers requiring user activation.
    audio = new AudioContext();
    Promise.all([audio.resume(), audio.audioWorklet.addModule(workletUrl)])
      .then(() => { if (!disposed) worker.postMessage('init'); }).catch(unavailable);
  } catch { unavailable(); }

  return { stop, dispose };
}
