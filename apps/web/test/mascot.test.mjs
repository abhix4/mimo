import test from 'node:test';
import assert from 'node:assert/strict';
import { MascotController, expressionNames, interpolatePoses } from '../src/features/mascot/engine/controller.ts';
import { sampleHop, hopDuration, hopTiming } from '../src/features/mascot/engine/motion.ts';
import { sampleMimoPose } from '../src/features/mascot/engine/mimo/pose.ts';
const controller = () => new MascotController({ now: 0, random: () => 0 });
test('curiosity and thinking keep distinct emotes through blinks and transitions', () => {
  const curious = sampleMimoPose('curious', 'curious', 500, 500, false);
  const blink = sampleMimoPose('blink', 'curious', 100, 600, false);
  const thinking = sampleMimoPose('thinking', 'thinking', 500, 500, false);
  assert.equal(curious.question, 1);
  assert.equal(curious.thought, 0);
  assert.equal(blink.question, 1);
  assert.equal(thinking.question, 0);
  assert.equal(thinking.thought, 1);
  const transition = interpolatePoses(curious, thinking, .5);
  assert.ok(transition.question > 0 && transition.question < 1);
  assert.ok(transition.thought > 0 && transition.thought < 1);
});
test('sleep emotes rise in both sleep states and remain visible and still with reduced motion', () => {
  for (const state of ['sleep', 'sleepy']) {
    const start = sampleMimoPose(state, state, 100, 100, false);
    const later = sampleMimoPose(state, state, 1500, 1500, false);
    assert.notEqual(start.snoreRise, later.snoreRise);
    for (const time of [0, 800, 3200, 10000]) {
      const still = sampleMimoPose(state, state, time, time, true);
      assert.equal(still.sleep, 1);
      assert.equal(still.snoreRise, 0);
      assert.equal(still.emoteMotion, 0);
      assert.equal(still.emoteBob, 0);
      assert.equal(still.emotePulse, 1);
    }
  }
});
test('every expression produces finite procedural joint controls', () => {
  for (const expression of expressionNames) {
    const c = controller(); c.setState(expression, 1);
    const pose = c.sample(250).pose;
    assert.equal(pose.state, expression);
    for (const [key, value] of Object.entries(pose)) if (key !== 'state') assert.ok(Number.isFinite(value), `${expression}.${key}`);
  }
});
test('joint interpolation is bounded and keeps the destination expression identity', () => {
  const c = controller(); const idle = c.sample(0).pose;
  c.setState('thinking', 1); const thinking = c.sample(400).pose;
  const halfway = interpolatePoses(idle, thinking, 0.5);
  assert.equal(halfway.state, 'thinking');
  assert.ok(halfway.rightArm > Math.min(idle.rightArm, thinking.rightArm) && halfway.rightArm < Math.max(idle.rightArm, thinking.rightArm));
  assert.equal(interpolatePoses(idle, thinking, 0).rightArm, idle.rightArm);
  assert.equal(interpolatePoses(idle, thinking, 1).rightArm, thinking.rightArm);
});
test('tap hops, repeated taps giggle, and reactions return to the base expression', () => {
  const c = controller(); c.tap(100);
  assert.ok(c.sample(500).pose.y < -20, 'a tap lifts the feet into a hop');
  c.tap(400); c.tap(600);
  assert.equal(c.sample(700).pose.state, 'laughing');
  assert.ok(c.sample(700).pose.mouthOpen > 0.8);
  c.tap(800); assert.equal(c.sample(900).pose.state, 'laughing');
  assert.equal(c.sample(2400).pose.state, 'idle');
});
test('lifecycle events promptly take over and completed activities celebrate temporarily', () => {
  const c = controller(); c.tap(100);
  c.setState('listening', 200); assert.equal(c.sample(220).pose.state, 'listening');
  c.setState('thinking', 300); assert.equal(c.sample(320).pose.state, 'thinking');
  c.setState('talking', 400); assert.equal(c.sample(420).pose.state, 'talking');
  c.celebrate(500); assert.equal(c.sample(700).pose.state, 'celebrating');
  assert.equal(c.sample(2800).pose.state, 'talking');
});
test('state changes morph and repeated base updates do not restart an expression', () => {
  const c = controller(); c.setState('curious', 100);
  const midway = c.sample(190);
  assert.ok(midway.blend > 0 && midway.blend < 1);
  assert.equal(midway.previous.state, 'idle');
  c.setState('curious', 240);
  assert.equal(c.sample(350).blend, 1);
});
test('idle blinking and occasional variations do not interrupt thinking', () => {
  const c = controller(); assert.equal(c.sample(3001).pose.state, 'blink');
  c.sample(3530); c.sample(6302); c.sample(6830);
  assert.equal(c.sample(8001).pose.state, 'ears');
  const listening = controller(); listening.setState('listening', 1);
  assert.equal(listening.sample(3002).pose.state, 'blink');
  assert.equal(listening.sample(3530).pose.state, 'listening');
  const busy = controller(); busy.setState('thinking', 1);
  assert.equal(busy.sample(100000).pose.state, 'thinking');
});
test('reduced motion has no hop, breathing, rotation or random animation, but still expresses reactions', () => {
  const c = controller(); c.setReducedMotion(true, 0); c.tap(100);
  const snapshot = c.sample(200);
  assert.equal(snapshot.previous, null);
  assert.equal(snapshot.pose.scaleX, 1); assert.equal(snapshot.pose.scaleY, 1);
  assert.equal(snapshot.pose.rotation, 0); assert.equal(snapshot.pose.y, 0);
  c.reset(300); assert.equal(c.sample(100000).pose.state, 'idle');
  c.celebrate(100001); assert.equal(c.sample(100200).pose.state, 'celebrating');
  assert.ok(c.nextChangeAt > 100200);
});

test('blinking, ears and talking animate individual facial/ear controls', () => {
  const c = controller(); c.setState('blink', 0);
  assert.ok(c.sample(110).pose.eyeOpen < 0.1);
  assert.ok(c.sample(480).pose.eyeOpen > 0.9);
  c.setState('ears', 1000);
  assert.notEqual(c.sample(1100).pose.leftEar, c.sample(1350).pose.leftEar);
  c.setState('talking', 2000);
  const first = c.sample(2050).pose, second = c.sample(2300).pose;
  assert.notEqual(first.mouthOpen, second.mouthOpen);
  assert.equal(first.rightArm, second.rightArm, 'talking does not swap body poses');
});

test('interrupting an expression starts the next morph at the visible joint positions', () => {
  const c = controller(); c.setState('happy', 100);
  const before = c.sample(170);
  const visible = interpolatePoses(before.previous, before.pose, before.blend);
  c.setState('thinking', 170);
  const after = c.sample(170);
  assert.equal(after.previous.rightArm, visible.rightArm);
  assert.equal(after.previous.eyeSmile, visible.eyeSmile);
});

test('hop has a grounded anticipation, ballistic arc, landing spring and full settle', () => {
  const crouch = sampleHop(80), apex = sampleHop(hopTiming.anticipation + hopTiming.flight / 2);
  assert.equal(crouch.lift, 0); assert.ok(crouch.squash < 0);
  assert.equal(apex.lift, -26); assert.ok(apex.shadowScale < crouch.shadowScale);
  assert.equal(crouch.tuck, 0); assert.equal(apex.tuck, 1);
  assert.ok(apex.shadowOpacity < crouch.shadowOpacity);
  const impact = sampleHop(hopTiming.anticipation + hopTiming.flight + 80);
  assert.equal(impact.lift, 0); assert.ok(impact.squash < 0); assert.ok(impact.headLag > 0);
  assert.equal(impact.tuck, 0, "paws extend before landing");
  const settled = sampleHop(hopDuration + 1);
  assert.equal(settled.lift, 0); assert.equal(settled.squash, 0); assert.equal(settled.shadowScale, 1);
});
test('takeoff and stretch-release curves have no pose discontinuities', () => {
  for (const boundary of [hopTiming.anticipation, hopTiming.anticipation + hopTiming.flight * 0.16, hopTiming.anticipation + hopTiming.flight]) {
    const before = sampleHop(boundary - 0.001), after = sampleHop(boundary + 0.001);
    for (const key of ['squash', 'headLag', 'earLag', 'armSwing']) assert.ok(Math.abs(before[key] - after[key]) < 0.001, key);
  }
});
test('mid-air taps queue a hop rather than teleporting to the floor', () => {
  const c = controller(); c.tap(0);
  const before = c.sample(300).pose.y; c.tap(300);
  const after = c.sample(301).pose.y;
  assert.ok(before < -20 && after < -20);
  assert.ok(Math.abs(before - after) < 1);
  assert.ok(c.sample(hopDuration + hopTiming.anticipation + hopTiming.flight / 2).pose.y < -20);
});
test('giggles preserve the current landing and cancel surplus queued hops', () => {
  const c = controller(); c.tap(0); c.tap(200); c.tap(350);
  assert.equal(c.sample(400).pose.state, 'laughing');
  assert.ok(c.sample(400).pose.y < -20);
  assert.ok(c.sample(hopDuration + 200).pose.y >= -2);
});
test('expression changes preserve the physical hop trajectory', () => {
  const c = controller(); c.tap(0); const before = c.sample(350);
  c.setState('thinking', 350); const after = c.sample(350);
  assert.equal(after.pose.y, before.pose.y);
  assert.equal(after.previous.y, before.pose.y);
});

test('attention approaches the pointer gently, times out, and respects focused/reduced states', () => {
  const c = controller(); c.lookAt(1, -1, 100);
  const starting = c.sample(100).pose, following = c.sample(400).pose;
  assert.equal(starting.gazeX, 0);
  assert.ok(following.gazeX > 1 && following.gazeX < 2);
  assert.ok(following.gazeY < 0);
  assert.equal(c.sample(2300).pose.gazeX, 0);
  c.setState('thinking', 2400); c.lookAt(-1, 1, 2500);
  assert.equal(c.sample(2800).pose.gazeX, 2, 'pointer does not hijack the thinking pose');
  c.setReducedMotion(true, 2900); c.setState('idle', 3000); c.lookAt(1, 1, 3100);
  assert.equal(c.sample(3300).pose.gazeX, 0);
});
test('successive hops vary within a gentle range without changing an active trajectory', () => {
  const c = controller(); c.tap(0); const first = c.sample(360).pose.y;
  c.sample(hopDuration + 1); c.tap(1300); const second = c.sample(1660).pose.y;
  assert.ok(first < -20 && second < -20);
  assert.notEqual(first, second);
  assert.ok(Math.abs(first - second) < 4);
});
test('a held happy pose waves, then rests its paw; speech has quiet pauses', () => {
  const c = controller(); c.setState('happy', 0);
  assert.ok(c.sample(800).pose.rightArm < -1);
  assert.equal(c.sample(2700).pose.rightArm, -0.25);
  c.setState('talking', 3000);
  assert.ok(c.sample(5100).pose.mouthOpen < 0.05);
});
test('ear tips flex independently and remain still with reduced motion', () => {
  const c = controller(); c.setState('ears', 0);
  assert.notEqual(c.sample(200).pose.leftEarBend, c.sample(400).pose.leftEarBend);
  c.setReducedMotion(true, 500);
  assert.equal(c.sample(700).pose.leftEarBend, 0);
  assert.equal(c.sample(700).pose.rightEarBend, 0);
});


test('rig transitions lead with the face and let ear tips follow the head', () => {
  const c = controller(), start = c.sample(0).pose;
  const end = { ...start, mouthOpen: 1, headTilt: 1, leftEar: 1, leftEarBend: 1 };
  const pose = interpolatePoses(start, end, 0.4);
  const progress = key => (pose[key] - start[key]) / (end[key] - start[key]);
  assert.ok(progress('mouthOpen') > progress('headTilt'));
  assert.ok(progress('headTilt') > progress('leftEar'));
  assert.ok(progress('leftEar') > progress('leftEarBend'));
  for (const key of ['mouthOpen', 'headTilt', 'leftEar', 'leftEarBend']) {
    assert.equal(interpolatePoses(start, end, 0)[key], start[key]);
    assert.equal(interpolatePoses(start, end, 1)[key], end[key]);
  }
});
test('attention turns the head and facial plane together without changing proportions', () => {
  const c = controller(); c.lookAt(1, -1, 0);
  const pose = c.sample(250).pose;
  assert.ok(pose.headX > 0 && pose.faceX > 0 && pose.faceY < 0);
  assert.ok(pose.faceX < 2 && pose.headX < 2);
  c.setReducedMotion(true, 300);
  assert.equal(c.sample(500).pose.headX, 0);
  assert.equal(c.sample(500).pose.faceX, 0);
});
