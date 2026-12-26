import { mimoGeometry } from './minimal.ts';
import { hopDuration, msPerSecond } from '../motion.ts';

export const expressionNames = [
  'idle', 'blink', 'breathe', 'walk', 'run', 'jump', 'wave', 'happy', 'thinking',
  'sleep', 'surprised', 'sad', 'laughing', 'love',
  'neutral', 'wink', 'cry', 'angry', 'sleepy', 'excited',
  'ears', 'curious', 'listening', 'talking', 'concerned', 'celebrating',
] as const;
export type Expression = typeof expressionNames[number];
export const oneShotDurations = {
  blink: .52 * msPerSecond.ambient,
  jump: hopDuration,
  surprised: .6 * msPerSecond.gesture,
  wink: .65 * msPerSecond.gesture,
} as const;

export interface Pose {
  state: Expression;
  rotation: number; footTuck: number; x: number; y: number; scaleX: number; scaleY: number; shadowScale: number; shadowOpacity: number;
  headTilt: number; headX: number; headY: number; faceX: number; faceY: number; leftEar: number; rightEar: number; leftEarBend: number; rightEarBend: number;
  leftElbow: number; rightElbow: number;
  leftArm: number; rightArm: number; leftPawCurl: number; rightPawCurl: number;
  leftPawFront: number; rightPawFront: number; leftTouchAngle: number; wave: number;
  sparkleSpread: number; cheekPress: number; grin: number;
  eyeOpen: number; eyeSmile: number; gazeX: number; gazeY: number;
  browConcern: number; browRaise: number; noseTwitch: number; mouthOpen: number; mouthSmile: number;
  blush: number; sparkles: number; thought: number; question: number; sleep: number;
  emotePhase: number; surprise: number; emoteBob: number; emotePulse: number; emoteMotion: number;
  profile: number; stride: number; leftFootLift: number; rightFootLift: number;
  wink: number; tears: number; hearts: number; anger: number; starEyes: number; roundMouth: number; snoreRise: number;
}

/** Resolve the torso and head attachment points from one pose. */
export function resolveMimoRig(pose: Pose) {
  const { shoulder, head, sideTorsoScale, sideHeadScale } = mimoGeometry;
  const shoulderX = shoulder.x * pose.scaleX;
  return {
    torsoScaleX: 1 - pose.profile * sideTorsoScale,
    leftShoulderX: shoulderX * (1 - pose.profile * .7),
    rightShoulderX: shoulderX * (1 - pose.profile * .55),
    shoulderY: shoulder.y * pose.scaleY,
    headY: head.y + pose.headY - head.stretch * (pose.scaleY - 1),
    headScaleX: 1 - pose.profile * sideHeadScale,
  };
}

export type MimoRig = ReturnType<typeof resolveMimoRig>;
