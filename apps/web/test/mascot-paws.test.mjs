import assert from 'node:assert/strict';
import test from 'node:test';
import { hopDuration, msPerSecond, sampleHop } from '../src/features/mascot/engine/motion.ts';
import { mimoGeometry } from '../src/features/mascot/engine/mimo/minimal.ts';
import { armContour, resolvePaw } from '../src/features/mascot/engine/mimo/paws.ts';
import { applyBodyMotion, interpolatePoses, sampleMimoPose } from '../src/features/mascot/engine/mimo/pose.ts';
import { expressionNames, resolveMimoRig } from '../src/features/mascot/engine/mimo/rig.ts';

const frame = (state, ms = 500) => sampleMimoPose(state, state, ms, ms, false);
const paw = (pose, side = 'L') => resolvePaw(pose, resolveMimoRig(pose), side);
const tip = hand => ({
  x: hand.x + mimoGeometry.arm.tip * Math.sin(hand.angle),
  y: hand.y + mimoGeometry.arm.tip * Math.cos(hand.angle),
});

test('both paw outlines stay closed and finite through all expressions', () => {
  for (const name of expressionNames) {
    for (let ms = 0; ms < 1800; ms += 40) {
      for (const side of ['L', 'R']) {
        const hand = paw(frame(name, ms), side);
        assert.ok(Object.values(hand).every(Number.isFinite), name);
        assert.ok(hand.contact + hand.open <= 1, name);
        const path = armContour(hand);
        assert.doesNotMatch(path, /NaN|Infinity/, name);
        assert.match(path, /8\.5 0Z$/, name);
      }
    }
  }
});

test('the wrist follows the wave and the elbow bends during speech with a steady arm', () => {
  const peak = frame('wave', .31 * msPerSecond.gesture), follow = frame('wave', .375 * msPerSecond.gesture);
  assert.ok(peak.rightElbow > follow.rightElbow);
  assert.ok(peak.rightPawCurl > follow.rightPawCurl);
  assert.equal(paw(peak, 'R').open, 1);
  assert.equal(paw(peak, 'L').open, 0);
  const rest = frame('talking', 0), accent = frame('talking', .55 * msPerSecond.speech);
  assert.equal(rest.rightArm, accent.rightArm);
  assert.notEqual(rest.rightElbow, accent.rightElbow);
  assert.ok(Math.abs(paw(rest, 'R').angle - paw(accent, 'R').angle) > .3);
});

test('contact stays fixed on the head through a tilt, hop and landing', () => {
  const { bodyScale, head } = mimoGeometry;
  for (const [name, side] of [['happy', 'L'], ['happy', 'R'], ['thinking', 'L'], ['listening', 'L']]) {
    let anchor;
    for (let step = 0; step <= 30; step++) {
      const ms = hopDuration * step / 30;
      const pose = applyBodyMotion(frame(name, .38 * msPerSecond.gesture + ms * .4), sampleHop(ms));
      const hand = paw(pose, side);
      assert.equal(hand.contact, 1);
      const point = tip(hand);
      const dx = (point.x * bodyScale - hand.sign * pose.headX) / head.scale;
      const dy = (point.y * bodyScale - resolveMimoRig(pose).headY) / head.scale;
      const tilt = hand.sign * pose.headTilt;
      const x = dx * Math.cos(tilt) + dy * Math.sin(tilt);
      const y = dy * Math.cos(tilt) - dx * Math.sin(tilt);
      anchor ??= { x, y };
      assert.ok(Math.hypot(anchor.x - x, anchor.y - y) < .01, name);
    }
  }
});

test('the listening paw slides to the chin and releases smoothly on interruption', () => {
  const listen = frame('listening'), think = frame('thinking'), speak = frame('talking');
  const halfway = interpolatePoses(listen, think, .56);
  assert.ok(tip(paw(halfway)).y < paw(halfway).shoulderY);
  const reaching = interpolatePoses(frame('idle'), listen, .64);
  for (const [from, to] of [[listen, think], [think, listen], [halfway, speak], [reaching, think]]) {
    let last = paw(from);
    for (let i = 1; i <= 100; i++) {
      const hand = paw(interpolatePoses(from, to, i / 100));
      const delta = hand.angle - last.angle;
      assert.ok(Math.cos(delta) > .96, 'wrist flipped');
      assert.ok(Math.hypot(hand.x - last.x, hand.y - last.y) < 2.5, 'wrist jumped');
      last = hand;
    }
  }
});
