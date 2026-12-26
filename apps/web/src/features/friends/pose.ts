import type { FriendId } from '@wishper/contracts';
import { clamp, sampleMimoPose } from '../mascot/engine/mimo/pose.ts';
import type { Expression, Pose } from '../mascot/engine/mimo/rig.ts';
import { msPerSecond, track } from '../mascot/engine/motion.ts';

const flutter = track([0, 0], [.1, -.1], [.3, 1], [.46, .26], [.61, .94], [.78, .23], [.92, .7], [1.23, 0]);
const chirp = track([0, 0], [.29, 1], [.48, .08], [.66, .83], [.92, .16], [1.25, 0]);
const pawLift = track([0, 0], [.09, 0], [.37, 1], [.94, 1], [1.26, 0]);
const pawTurn = track([0, 0], [.35, -.4], [.53, .28], [.71, -.33], [.9, .16], [1.19, 0]);
const earFlick = track([0, 0], [.1, 1], [.24, -.24], [.36, .38], [.57, 0]);
const affection = track([0, 0], [.24, 1], [.87, 1], [1.28, 0]);

// Use the same pose channels as Mimo so an interruption blends from the
// visible wings or paw, including when the character is still airborne.
export function sampleFriendPose(friend: FriendId, state: Expression, elapsed: number, now: number, reduced: boolean): Pose {
  const pip = friend === 'pip';
  const time = pip ? now * 1.12 + 1500 : now * .91 + 3200;
  const p = sampleMimoPose(state, state, elapsed, time, reduced);
  const t = reduced ? .37 : Math.max(0, elapsed) / msPerSecond.gesture;
  const greeting = state === 'wave';
  const giggle = state === 'laughing';
  const excited = state === 'happy' || greeting;
  const beat = giggle ? .5 + .5 * Math.sin(t * 15) : 0;
  const side = pip ? 1 : -1;
  if (state === 'curious') {
    // Look down and in toward the draft. The controller adds local gaze on top.
    p.headTilt = side * .11;
    p.headX = side * 2;
    p.faceX = side * 1.4;
    p.faceY = 1.1;
    p.gazeX = side * 1.5;
    p.gazeY = 2;
  }
  if (greeting) {
    p.headTilt *= side;
    p.eyeSmile = .9 * p.wave;
  }
  p.hearts = excited ? affection(t) : giggle ? 1 : 0;
  if (pip) {
    const lift = excited ? flutter(t) : giggle ? .44 + .54 * beat : 0;
    const follow = excited ? flutter(t - .055) : lift;
    p.leftArm = (greeting ? .34 : 1.24) * lift;
    p.rightArm = -1.29 * follow;
    if (excited) p.mouthOpen = chirp(t);
    if (giggle) p.mouthOpen = .36 + .64 * beat;
    p.headY -= lift * 2.2;
  } else {
    p.leftPawFront = excited ? pawLift(t) : giggle ? .79 + .16 * beat : 0;
    p.leftPawCurl = excited ? pawTurn(t) : -.3 * beat;
    if (!reduced && state === 'idle') {
      p.leftEar -= .24 * earFlick((time / 1000) % 11);
      p.rightEar += .19 * earFlick((time / 1000 + 4) % 11);
    }
    p.headTilt += (greeting ? .04 : .13) * p.leftPawFront;
  }
  return p;
}

// Both tail stripes and the white tip follow the same centreline.
export function tailCurl(p: Pose) {
  const swish = Math.sin(p.emotePhase * .29) + .23 * Math.sin(p.emotePhase * .58 - .65);
  return clamp(.4 + swish * .36 * p.emoteMotion + p.leftPawFront * .28 + p.footTuck * .15);
}
