import assert from 'node:assert/strict';
import test from 'node:test';
import { MascotController, resolveFrame } from '../src/features/mascot/engine/controller.ts';
import { applyIdleGesture, gestureLengths } from '../src/features/mascot/engine/mimo/idle.ts';
import { sampleMimoPose } from '../src/features/mascot/engine/mimo/pose.ts';

const rest = ms => sampleMimoPose('idle', 'idle', ms, ms, false);

test('one greeting wave settles into a grounded idle for a long home visit', () => {
  for (const seed of [0, .36, .99]) {
    const c = new MascotController({ random: () => seed });
    c.fire('greet', 0);
    assert.equal(c.sample(500).pose.wave, 1);
    const waveEnd = c.nextChangeAt;
    const exit = c.sample(waveEnd).machine.transition;
    assert.equal(exit.from, 'wave');
    const cues = [];
    let active;
    for (let now = waveEnd + exit.duration; now < 135000; now += 50) {
      const { pose, machine } = c.sample(now);
      assert.equal(pose.state, 'idle');
      assert.equal(machine.transition, null);
      assert.equal(machine.reaction, null);
      assert.equal(machine.motion, 'grounded');
      assert.equal(pose.question + pose.sleep + pose.hearts + pose.wave + pose.sparkles, 0);
      const kind = pose.noseTwitch ? 'sniff' : pose.gazeX ? 'glance' : pose.eyeSmile ? 'settle' : null;
      if (kind && !active) cues.push({ kind, now });
      active = kind;
    }
    assert.ok(cues.length >= 3);
    assert.ok(cues[0].now >= waveEnd + 9000);
    for (let i = 1; i < cues.length; i++) {
      const previous = cues[i - 1];
      assert.notEqual(cues[i].kind, previous.kind);
      assert.ok(cues[i].now - previous.now >= (previous.now >= 61000 ? 24000 : 14000));
    }
  }
});

test('idle gestures begin and end at the live resting pose', () => {
  for (const [kind, duration] of Object.entries(gestureLengths)) {
    for (const side of [-1, 1]) {
      for (const ms of [0, duration]) {
        const pose = rest(ms);
        applyIdleGesture(pose, { kind, side, start: 0 }, ms);
        assert.deepEqual(pose, rest(ms), kind);
      }
    }
  }
});

function glancing() {
  const c = new MascotController({ random: () => .36 });
  for (let now = 0; now < 11400; now += 20) c.sample(now);
  assert.ok(c.sample(11400).pose.gazeX < -2);
  return c;
}

test('pointer attention replaces a glance and returns to center', () => {
  const c = glancing();
  c.lookAt(1, 0, 11400);
  assert.ok(c.sample(11400).pose.gazeX < -2);
  assert.equal(c.sample(11700).pose.gazeX, 1.8);
  assert.equal(c.sample(13800).pose.gazeX, 0);
});

test('interrupting a glance captures its visible pose and clears the old gesture', () => {
  for (const action of ['tap', 'typing']) {
    const c = glancing();
    const before = resolveFrame(c.sample(11400));
    if (action === 'tap') c.tap(11400);
    else c.setInputs({ typing: true }, 11400);
    const after = c.sample(11400);
    assert.equal(after.pose.state, action === 'tap' ? 'happy' : 'listening');
    assert.equal(resolveFrame(after).gazeX, before.gazeX);
    c.setInputs({ typing: false }, 11800);
    assert.equal(c.sample(12700).pose.gazeX, 0);
  }
});

test('reduced motion and returning from a suspended tab discard pending idle motion', () => {
  const c = glancing();
  c.setReducedMotion(true, 11400);
  const still = c.sample(11400);
  assert.equal(still.pose.gazeX, 0);
  assert.deepEqual(c.sample(92000), still);
  c.setReducedMotion(false, 92000);
  const resumed = c.sample(190000);
  assert.equal(resumed.machine.face, null);
  assert.equal(resumed.machine.reaction, null);
  assert.deepEqual(c.sample(190500).pose, rest(190500));
});
