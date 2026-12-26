import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { sampleFriendPose, tailCurl } from '../src/features/friends/pose.ts';
import { positionFriend } from '../src/features/friends/rig.ts';
import { MascotController, resolveFrame } from '../src/features/mascot/engine/controller.ts';
import { bindContour } from '../src/features/mascot/engine/mimo/contours.ts';
import { hopTiming, hopDuration } from '../src/features/mascot/engine/motion.ts';

const apex = hopTiming.anticipation + hopTiming.flight / 2;
const makeFriend = friend => new MascotController({
  random: () => 0,
  samplePose: (...args) => sampleFriendPose(friend, ...args),
});
const frame = (controller, now) => resolveFrame(controller.sample(now));

for (const friend of ['pip', 'clover']) {
  test(friend + ' has scoped local artwork and compatible animated contours', () => {
    const art = readFileSync(new URL('../src/features/friends/' + friend + '.svg', import.meta.url), 'utf8');
    const ids = [...art.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(ids.length, new Set(ids).size);
    assert.ok(ids.every(id => id.startsWith(friend + '-')));
    for (const [, id] of art.matchAll(/(?:href="#|url\(#)([\w-]+)/g)) {
      assert.ok(ids.includes(id), 'Missing ' + id);
    }
    const controls = new Set();
    for (const [path] of art.matchAll(/<path\s[^>]*data-[^>]+>/g)) {
      const rest = path.match(/\sd="([^"]+)"/)[1];
      const variants = Object.fromEntries([...path.matchAll(/data-(\w+)="([^"]+)"/g)].map(([, key, d]) => [key, d]));
      const blend = bindContour(rest, variants);
      for (const key in variants) {
        controls.add(key);
        assert.doesNotMatch(blend({ [key]: .5 }), /NaN|Infinity/);
        const tokens = path => path.match(/[a-z]|-?\d+(?:\.\d+)?/gi);
        assert.deepEqual(tokens(blend({ [key]: 1 })), tokens(variants[key]));
      }
    }
    assert.deepEqual(controls, new Set(friend === 'pip' ? ['blink', 'smile', 'open'] : ['blink', 'smile', 'open', 'curl', 'wave']));
  });

  test(friend + ' keeps the head rigid through crouch, flight and landing', () => {
    const c = makeFriend(friend);
    c.tap(0);
    const transforms = new Map();
    const move = (layer, value) => transforms.set(layer, value);
    for (const time of [hopTiming.anticipation, apex, hopTiming.anticipation + hopTiming.flight + 90]) {
      const p = frame(c, time);
      positionFriend(move, friend, p);
      assert.doesNotMatch(transforms.get('motion'), /scale/);
      assert.doesNotMatch(transforms.get('head'), /scale/);
      assert.match(transforms.get('torso'), /scale/);
      const headY = Number(transforms.get('head').match(/translate\(\S+ (\S+?)\)/)[1]);
      const bodyHeight = 64 * p.scaleY;
      assert.ok(Math.abs(headY + bodyHeight - p.headY - 64) < 1e-6);
    }
  });

  test(friend + ' looks toward the pointer, blinks and turns inward for a draft', () => {
    const c = makeFriend(friend);
    c.lookAt(1, -1, 0);
    const gaze = frame(c, 250);
    assert.ok(gaze.gazeX > 1 && gaze.gazeY < 0);
    assert.equal(frame(c, 2500).gazeX, 0);
    assert.equal(c.sample(3000).machine.face, 'blink');
    assert.equal(frame(c, 3110).eyeOpen, 0);
    c.setState('curious', 4000);
    const draft = frame(c, 4500);
    assert.equal(Math.sign(draft.gazeX), friend === 'pip' ? 1 : -1);
    assert.ok(draft.gazeY > 0 && draft.eyeOpen === 1);
  });

  test(friend + ' blends out of a wave, queues one hop and giggles on the third tap', () => {
    const c = makeFriend(friend);
    c.fire('greet', 0);
    const wave = frame(c, 500);
    assert.equal(wave.hearts, 1);
    assert.equal(wave.y, 0);
    c.tap(500);
    const start = frame(c, 500);
    for (const key of ['headTilt', 'leftPawFront', 'rightArm', 'mouthOpen']) assert.equal(start[key], wave[key]);
    const hop = frame(c, 500 + apex);
    assert.ok(hop.y < -20 && hop.shadowScale < 1 && hop.eyeSmile === 1);
    c.tap(1000);
    assert.equal(c.sample(1000).machine.motion, 'queued');
    c.tap(1150);
    const giggle = c.sample(1500);
    assert.equal(giggle.machine.reaction, 'laughing');
    assert.equal(giggle.machine.motion, 'hop');
    assert.equal(c.sample(500 + hopDuration).machine.motion, 'grounded');
    assert.equal(frame(c, 3600).state, 'idle');
  });

  test(friend + ' keeps static expressions and expires a reduced-motion greeting', () => {
    for (const state of ['idle', 'curious', 'happy', 'laughing', 'wave']) {
      const sample = time => sampleFriendPose(friend, state, time, time, true);
      assert.deepEqual(sample(0), sample(1250), state);
    }
    const c = makeFriend(friend);
    c.setReducedMotion(true, 0);
    c.tap(100);
    const greeting = frame(c, 100);
    assert.equal(greeting.hearts, 1);
    assert.equal(greeting.y, 0);
    c.lookAt(1, 1, 300);
    assert.deepEqual(frame(c, 1200), greeting);
    assert.equal(frame(c, c.nextChangeAt).state, 'idle');
    assert.equal(c.nextChangeAt, null);
  });
}

test('Pip flutters and opens the bill while Clover turns a raised paw and curls the tail', () => {
  const pip = makeFriend('pip');
  const clover = makeFriend('clover');
  assert.notEqual(tailCurl(frame(clover, 0)), tailCurl(frame(clover, 1200)));
  pip.tap(1400);
  clover.tap(1400);
  const first = frame(pip, 1760);
  const second = frame(pip, 1952);
  assert.ok(first.leftArm > 1 && first.rightArm < -.8 && first.mouthOpen > .95);
  assert.ok(second.leftArm < .6 && second.mouthOpen < .2);
  const paw = frame(clover, 1850);
  const turn = frame(clover, 2050);
  assert.equal(paw.leftPawFront, 1);
  assert.ok(paw.leftPawCurl < 0 && turn.leftPawCurl > 0);
  assert.equal(frame(clover, 3050).leftPawFront, 0);
});
