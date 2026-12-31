import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { speechInsertion, Transcript } from '../src/features/dictation/transcript.ts';
import { elapsedTime, voiceLevels } from '../src/features/dictation/meter.ts';

test('meter reflects the input level, including silence and short final packets', () => {
  const samples = new Float32Array(1600);
  assert.deepEqual(voiceLevels(samples), [0, 0]);
  samples.fill(.01, 0, 800);
  samples.fill(.14, 800);
  const [soft, loud] = voiceLevels(samples);
  assert.ok(soft > 0 && soft < loud && loud <= 1);
  assert.deepEqual(voiceLevels(new Float32Array(99).fill(1)), [1]);
});

test('the dictation timer counts captured audio in minutes and seconds', () => {
  assert.equal(elapsedTime(15999), '0:00');
  assert.equal(elapsedTime(16000), '0:01');
  assert.equal(elapsedTime(16000 * 62), '1:02');
  assert.equal(elapsedTime(16000 * 675), '11:15');
});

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

test('speech goes at the caret and preserves punctuation and whitespace around it', () => {
  assert.equal(speechInsertion('', '', ' Today ').insert, 'Today');
  assert.equal(speechInsertion('Today', 'home', 'I walked').insert, ' I walked ');
  assert.equal(speechInsertion('Today  ', ' home', 'I walked').insert, 'I walked');
  assert.equal(speechInsertion('Today\n', '.', 'I walked').insert, 'I walked');
  assert.equal(speechInsertion('Today', 'home', '').insert, '');
});

test('the field limit includes separators and never truncates the original draft', () => {
  assert.deepEqual(speechInsertion('I', 'home', 'went', 6), { insert: ' went ', full: false });
  assert.deepEqual(speechInsertion('I', 'home', 'went straight', 6), { insert: ' went ', full: true });
  assert.deepEqual(speechInsertion('', '', 'a🐇', 2), { insert: 'a', full: true });
  assert.deepEqual(speechInsertion('Full', '', 'more', 1), { insert: '', full: true });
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
    processor.port.onmessage({ data: 'pause' });
    assert.equal(processor.process([[mic]]), true);
    assert.equal(packets.length, 0);
    processor.port.onmessage({ data: 'resume' });
    for (let start = 0; start < mic.length; start += 128) {
      processor.process([[mic.subarray(start, start + 128)]]);
    }
    assert.equal(packets.length, 2);
    // Finishing while paused must drain the pre-pause tail exactly once.
    processor.port.onmessage({ data: 'pause' });
    processor.process([[new Float32Array(128)]]);
    processor.port.onmessage({ data: 'flush' });
    assert.equal(packets.pop(), 'finish');
    assert.deepEqual(packets.map(chunk => chunk.length), [1600, 1600, 800]);
    assert.ok(packets.every(chunk => chunk.every(value => value === 0.5)));
    assert.equal(processor.process([[mic]]), false);
  });
}
