import { msPerSecond, track } from '../motion.ts';
import type { Pose } from './rig.ts';

// Each gesture starts and finishes at zero influence on the resting pose.
const sniff = track([0, 0], [.11, 1], [.22, .12], [.35, .76], [.52, 0]);
const perk = track([0, 0], [.31, .22], [.49, 1], [.68, -.18], [.88, .08], [1.18, 0]);
const look = track([0, 0], [.2, 1], [1.12, 1], [1.48, 0]);
const lean = track([0, 0], [.46, 1], [.96, .94], [1.78, 0]);
const smile = track([0, 0], [.36, 0], [.62, 1], [.96, 1], [1.42, 0]);
const exhale = track([0, 0], [.42, -.26], [1.06, 1], [2.18, 0]);
const release = track([0, 1], [.24, 0]);

export const gestureLengths = {
  sniff: 1.4 * msPerSecond.ambient,
  glance: 2.1 * msPerSecond.ambient,
  settle: 2.4 * msPerSecond.ambient,
};
export type Gesture = keyof typeof gestureLengths;
export interface IdleGesture {
  kind: Gesture;
  side: -1 | 1;
  start: number;
  releaseAt?: number;
}

/** Apply a small gesture to a fresh idle sample, keeping the feet and breath in place. */
export function applyIdleGesture(p: Pose, gesture: IdleGesture, now: number) {
  const { kind, side, start, releaseAt } = gesture;
  const t = (now - start) / msPerSecond.ambient;
  const weight = releaseAt === undefined ? 1 : release((now - releaseAt) / msPerSecond.ambient);
  if (kind === 'sniff') {
    const twitch = sniff(t) * weight;
    p.noseTwitch = twitch;
    p.faceY -= .72 * twitch;
    p.browRaise += .22 * twitch;
    // One ear catches up after the second sniff. The tip trails its root.
    const root = .18 * perk(t) * weight;
    const tip = .1 * perk(t - .09) * weight;
    if (side < 0) { p.leftEar -= root; p.leftEarBend += tip; }
    else { p.rightEar += root; p.rightEarBend -= tip; }
  } else if (kind === 'glance') {
    const eyes = look(t) * weight;
    const head = lean(t - .09) * weight;
    const ears = lean(t - .24) * weight;
    p.gazeX += side * 2.3 * eyes;
    p.gazeY -= 1.45 * eyes;
    p.faceX += side * 1.65 * head;
    p.headX += side * 2.6 * head;
    p.headTilt += side * .07 * head;
    p.browRaise += .38 * eyes;
    p.leftEar -= side * .085 * ears;
    p.rightEar -= side * .085 * ears;
  } else {
    const ease = exhale(t) * weight;
    const paws = exhale(t - .14) * weight;
    p.eyeSmile = smile(t) * weight;
    p.blush += .1 * p.eyeSmile;
    p.headY += 2.1 * ease;
    p.headTilt += side * .038 * ease;
    p.leftEar -= .1 * ease;
    p.rightEar += .08 * ease;
    p.leftArm -= .09 * paws;
    p.rightArm += .07 * paws;
    p.leftElbow -= .18 * paws;
    p.rightElbow -= .14 * paws;
  }
}
