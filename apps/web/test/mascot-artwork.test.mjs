import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { bindContour } from '../src/features/mascot/engine/mimo/contours.ts';
import { sampleMimoPose } from '../src/features/mascot/engine/mimo/pose.ts';
import { expressionNames } from '../src/features/mascot/engine/mimo/rig.ts';
import { msPerSecond } from '../src/features/mascot/engine/motion.ts';

const art = readFileSync(new URL('../src/features/mascot/engine/mimo/mimo.svg', import.meta.url), 'utf8');

test('each SVG layer has a unique ID and every paint, mask and instance resolves', () => {
  const ids = [...art.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [, id] of art.matchAll(/(?:href="#|url\(#)([\w-]+)/g)) {
    assert.ok(ids.includes(id), `missing local layer ${id}`);
  }
});

test('each authored contour blends from rest to its target and back without changing commands', () => {
  const channels = new Set();
  const normalize = d => d.replaceAll(/\s/g, '');
  for (const [path] of art.matchAll(/<path\s[^>]*data-[^>]+>/g)) {
    const rest = path.match(/\sd="([^"]+)"/)[1];
    const variants = Object.fromEntries([...path.matchAll(/data-(\w+)="([^"]+)"/g)].map(([, key, d]) => [key, d]));
    const blend = bindContour(rest, variants);
    for (const [key, target] of Object.entries(variants)) {
      channels.add(key);
      assert.doesNotMatch(blend({ [key]: .53 }), /NaN|Infinity/);
      assert.equal(normalize(blend({ [key]: 1 })), normalize(target));
      assert.equal(normalize(blend({})), normalize(rest));
    }
  }
  assert.deepEqual(channels, new Set(['fold', 'side', 'blink', 'smile', 'curl', 'cup', 'open', 'grin', 'frown', 'round']));
});

test('a contour can blend several targets at once and rejects incompatible knots', () => {
  const blend = bindContour('M0-2Q1 0 4 0Z', { up: 'M0 6Q1 8 4 0Z', left: 'M-8-2Q1 0 4 0Z' });
  assert.equal(blend({ up: .5, left: .25 }), 'M -2 2 Q 1 4 4 0 Z');
  assert.throws(() => bindContour('M0 0Q1 2 3 4', { broken: 'M0 0L1 2' }), /Incompatible/);
});

test('speech changes vowel shape and the ear follows the accented nod into a rest', () => {
  const frame = seconds => {
    const ms = seconds * msPerSecond.speech;
    return sampleMimoPose('talking', 'talking', ms, ms, false);
  };
  assert.ok(frame(.65).roundMouth > .5);
  assert.ok(frame(.49).headY > frame(.61).headY);
  assert.ok(frame(.49).rightEarBend < frame(.61).rightEarBend);
  assert.equal(frame(2.1).mouthOpen, 0);
  assert.equal(frame(2.4).rightEarBend, frame(0).rightEarBend);
});

test('reduced motion freezes all artwork controls for every expression', () => {
  for (const state of expressionNames) {
    const pose = ms => sampleMimoPose(state, state, ms, ms, true);
    assert.deepEqual(pose(0), pose(1390), state);
  }
});
