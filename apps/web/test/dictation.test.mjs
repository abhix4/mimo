import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { speechPrefix, Transcript } from '../src/features/dictation/transcript.ts';

test('streaming hypotheses replace only the uncertain words until the final pass', () => {
  const transcript = new Transcript();
  const commit = text => ({ type: 'commit', words: [{ text }] });
  const partial = text => ({ type: 'partial', open: [{ text: 'a' }], tail: [{ text }] });
  assert.equal(transcript.update([commit('Saw'), partial('habit')]), 'Saw a habit');
  assert.equal(transcript.update([partial('rabbit')]), 'Saw a rabbit');
  assert.equal(transcript.update([commit('a'), commit('rabbit')]), 'Saw a rabbit');
  const words = [{ text: 'I saw a rabbit' }, { text: '.', join: true }];
  assert.equal(transcript.update([{ type: 'replace', words }]), 'I saw a rabbit.');
  assert.equal(transcript.update([]), 'I saw a rabbit.');
  assert.equal(new Transcript().update([]), '');
});

test('dictation preserves existing text and adds only a missing separator', () => {
  assert.equal(speechPrefix(''), '');
  assert.equal(speechPrefix('Today'), 'Today ');
  assert.equal(speechPrefix('Today  '), 'Today  ');
  assert.equal(speechPrefix('Today\n'), 'Today\n');
});

for (const sampleRate of [16000, 44100, 48000]) {
  test(`microphone at ${sampleRate} Hz emits 16 kHz packets and flushes the last partial packet`, () => {
    const packets = [];
    let processor;
    const source = readFileSync(new URL('../src/features/dictation/pcm.worklet.js', import.meta.url), 'utf8');
    runInNewContext(source, {
      sampleRate,
      AudioWorkletProcessor: class {
        port = { postMessage: data => packets.push(data) };
      },
      registerProcessor(name, Processor) {
        assert.equal(name, 'dictation-pcm');
        processor = new Processor();
      },
    });
    const mic = new Float32Array(sampleRate / 4).fill(0.5);
    for (let start = 0; start < mic.length; start += 128) {
      processor.process([[mic.subarray(start, start + 128)]]);
    }
    assert.equal(packets.length, 2);
    processor.port.onmessage({ data: 'flush' });
    assert.equal(packets.pop(), 'finish');
    assert.deepEqual(packets.map(chunk => chunk.length), [1600, 1600, 800]);
    assert.ok(packets.every(chunk => chunk.every(value => value === 0.5)));
    assert.equal(processor.process([[mic]]), false);
  });
}
