import test from 'node:test';
import assert from 'node:assert/strict';
import { MascotController, resolveFrame } from '../src/features/mascot/engine/controller.ts';
import { hopTiming, msPerSecond } from '../src/features/mascot/engine/motion.ts';
import { sampleGait, transitionFor } from '../src/features/mascot/engine/mimo/machine.ts';
import { sampleMimoPose } from '../src/features/mascot/engine/mimo/pose.ts';

const controller = () => new MascotController({ random: () => 0 });

test('batched inputs pick one activity and remember masked requests', () => {
  const c = controller();
  c.setInputs({ speaking: true, typing: true, pending: true, expression: 'curious' }, 0);
  assert.deepEqual(c.sample(50).machine.transition, { from: 'idle', to: 'thinking', duration: 300 });
  c.setInputs({ expression: 'concerned', pending: true }, 80);
  assert.equal(c.sample(300).previous, null, 'a lower priority change cannot restart the mix');
  c.setInputs({ pending: false }, 450);
  assert.equal(c.sample(450).machine.activity, 'listening');
  c.setInputs({ typing: false }, 500);
  assert.equal(c.sample(500).machine.activity, 'talking');
  c.setInputs({ speaking: false }, 700);
  assert.equal(c.sample(700).machine.activity, 'concerned');
});

test('an interrupted dialogue edge captures the actual in-between joints and gaze', () => {
  const c = controller();
  c.setInputs({ typing: true }, 0);
  c.lookAt(1, -.7, 20);
  c.setInputs({ pending: true }, 400);
  const before = c.sample(550);
  assert.equal(before.machine.transition.duration, 460);
  c.setInputs({ pending: false, typing: false, speaking: true }, 550);
  const after = c.sample(550);
  assert.deepEqual(after.previous, resolveFrame(before));
  assert.equal(after.machine.transition.duration, 340);
  assert.equal(c.sample(890).machine.transition, null);
  assert.equal(transitionFor('sleep', 'surprised').duration, 150);
});

test('speech starts while the thinking paw is still settling', () => {
  const c = controller();
  c.setState('thinking', 0);
  c.setState('talking', 800);
  const frame = c.sample(1110);
  assert.ok(frame.blend > 0 && frame.blend < 1);
  const pose = resolveFrame(frame);
  assert.ok(pose.mouthOpen > .1);
  assert.ok(pose.leftPawFront > 0 && pose.leftPawFront < 1);
});

test('default playback fits the gesture and custom deadlines use real milliseconds', () => {
  const c = controller();
  c.play('wave', 0);
  assert.equal(c.nextChangeAt, 1440);
  assert.equal(c.sample(1050).pose.wave, 1);
  assert.equal(c.sample(1440).machine.transition.duration, 480);
  assert.equal(c.sample(1920).previous, null);
  c.play('happy', 2500);
  assert.equal(c.nextChangeAt, 4900);
  c.play('wink', 3000, 400);
  assert.equal(c.nextChangeAt, 3400);
  assert.equal(c.sample(3400).machine.face, null);
  assert.equal(c.nextChangeAt, 4900);
});

test('a face trigger during a dialogue mix leaves the body and mouth timing intact', () => {
  for (const [from, to] of [['listening', 'thinking'], ['thinking', 'talking']]) {
    const c = controller();
    c.setState(from, 0);
    c.setState(to, 500);
    const before = resolveFrame(c.sample(680));
    c.fire('wink', 680);
    const after = resolveFrame(c.sample(680));
    assert.deepEqual(after, before);
    const later = resolveFrame(c.sample(840));
    assert.equal(later.state, to);
    assert.equal(later.wink, 1);
  }
});

test('a wink and a hop layer over speech without resetting syllables', () => {
  const c = controller();
  c.setInputs({ speaking: true }, 0);
  c.fire('wink', 300);
  c.fire('hop', 300);
  const apex = 300 + hopTiming.anticipation + hopTiming.flight / 2;
  const mid = c.sample(apex);
  assert.deepEqual(mid.machine, { activity: 'talking', reaction: null, face: 'wink', motion: 'hop', transition: null });
  assert.equal(mid.pose.wink, 1);
  assert.equal(mid.pose.y, -24);
  for (const time of [apex, 1100, 1960]) {
    const speech = sampleMimoPose('talking', 'talking', time, time, false);
    assert.equal(c.sample(time).pose.mouthOpen, speech.mouthOpen);
  }
  assert.equal(c.sample(1960).machine.face, null);
  assert.equal(c.sample(1960).machine.motion, 'grounded');
});

test('a reaction exits on its own deadline and the activity clock keeps running', () => {
  const c = controller();
  c.setState('happy', 0);
  c.celebrate(500);
  c.fire('giggle', 600);
  assert.equal(c.sample(700).machine.reaction, 'celebrating');
  assert.equal(c.nextChangeAt, 3380);
  const late = c.sample(4600);
  assert.equal(late.machine.reaction, null);
  assert.equal(late.previous, null, 'a late frame does not start a new fade');
  assert.equal(late.pose.rightArm, -.25, 'returning does not repeat the cheek squeeze');
});

test('greeting is a consumable trigger and yields to the conversation', () => {
  const c = controller();
  c.fire('greet', 0);
  assert.equal(c.sample(400).pose.state, 'wave');
  c.setInputs({ typing: true }, 500);
  c.fire('greet', 600);
  c.tap(700); c.tap(800); c.tap(900);
  assert.equal(c.sample(1000).machine.activity, 'listening');
  assert.equal(c.sample(1000).machine.reaction, null);
  c.setInputs({ typing: false }, 1100);
  assert.equal(c.sample(1250).machine.activity, 'idle');
  assert.equal(c.nextChangeAt, null);
});

test('speed blends matching footfalls and preserves phase across speed changes', () => {
  const c = controller();
  c.setInputs({ speed: 50 }, 0);
  const halfStep = .4 * msPerSecond.gait;
  const before = c.sample(halfStep);
  assert.equal(before.pose.state, 'walk');
  c.setInputs({ speed: 75 }, halfStep);
  const mixed = c.sample(halfStep);
  assert.equal(mixed.previous, null);
  assert.deepEqual(mixed.pose, sampleGait(75, .5, halfStep, false));
  assert.ok(mixed.pose.stride < before.pose.stride && mixed.pose.stride > -25);
  c.setInputs({ speed: 150 }, halfStep);
  assert.equal(c.sample(halfStep).pose.stride, -25);
  c.setInputs({ speed: NaN, typing: 'false', expression: 'invalid' }, halfStep);
  assert.equal(c.sample(halfStep).pose.state, 'run');
  c.setInputs({ speed: -10 }, halfStep);
  assert.equal(c.sample(halfStep).machine.activity, 'idle');
});

test('reduced motion schedules the earliest layer exit, then the remaining one', () => {
  const c = controller();
  c.setReducedMotion(true, 0);
  c.fire('celebrate', 10);
  c.fire('wink', 20);
  c.fire('hop', 20);
  assert.equal(c.nextChangeAt, 800);
  assert.equal(c.sample(200).machine.motion, 'grounded');
  assert.deepEqual(c.sample(200), c.sample(500));
  assert.equal(c.sample(800).machine.face, null);
  assert.equal(c.nextChangeAt, 2890);
  assert.equal(c.sample(2890).pose.state, 'idle');
  assert.equal(c.nextChangeAt, null);
});

test('reset clears inputs, pending triggers, motion and all layer clocks', () => {
  const c = controller();
  c.setInputs({ pending: true, speed: 80 }, 0);
  c.fire('hop', 1); c.fire('hop', 2); c.fire('blink', 3); c.celebrate(4);
  c.reset(100);
  assert.equal(c.nextChangeAt, null);
  assert.deepEqual(c.sample(200).machine, controller().sample(200).machine);
  c.setInputs({ pending: false }, 400);
  assert.equal(c.sample(500).machine.activity, 'idle');
});
