import { sampleHop, hopDuration, celebrationMotion, dampedSpring, type BodyMotion } from '../motion.ts';
import type { Expression, Pose } from './rig.ts';

export const dialogueTransitions: Readonly<Partial<Record<string, number>>> = {
  'listening:thinking': 420,
  'listening:talking': 320,
  'thinking:listening': 380,
  'thinking:talking': 300,
  'talking:listening': 360,
  'talking:thinking': 420,
};

export const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
export function interpolatePoses(previous: Pose, next: Pose, progress: number): Pose {
  const t = clamp(progress);
  const result = { ...next };
  if (t === 1) return result;
  for (const key of Object.keys(next) as (keyof Pose)[]) {
    if (key === 'state') continue;
    // Face leads, head follows, soft extremities arrive last. Bounded easing
    // preserves the physical hop shared by both endpoints.
    const isPaw = key.endsWith('Arm') || key.endsWith('PawCurl');
    const delay = key.includes('EarBend') ? 0.22 : key.includes('Ear') ? 0.13 : key.startsWith('head') ? 0.07
      : isPaw && next.state === 'thinking' ? .16
      : key === 'mouthOpen' && previous.state === 'thinking' && next.state === 'talking' ? .32
      : 0;
    const phase = clamp((t - delay) / (1 - delay));
    const ease = phase * phase * (3 - 2 * phase);
    result[key] = previous[key] + (next[key] - previous[key]) * ease;
  }
  return result;
}

export function applyBodyMotion(pose: Pose, motion: BodyMotion): Pose {
  const pawFollow = Math.abs(motion.armSwing) * 1.4;
  return { ...pose,
    y: Math.min(0, pose.y + motion.lift),
    footTuck: Math.max(pose.footTuck, motion.tuck),
    scaleY: pose.scaleY * (1 + motion.squash), scaleX: pose.scaleX / Math.sqrt(1 + motion.squash),
    headY: pose.headY + motion.headLag,
    leftEar: pose.leftEar - motion.earLag, rightEar: pose.rightEar + motion.earLag * 0.82,
    leftEarBend: pose.leftEarBend + motion.earLag * 0.8, rightEarBend: pose.rightEarBend - motion.earLag * 0.65,
    leftArm: pose.leftArm + motion.armSwing, rightArm: pose.rightArm - motion.armSwing,
    leftPawCurl: pose.leftPawCurl + pawFollow, rightPawCurl: pose.rightPawCurl - pawFollow,
    shadowScale: pose.shadowScale * motion.shadowScale, shadowOpacity: pose.shadowOpacity * motion.shadowOpacity / 0.1,
  };
}

/** Sample a character action with no dependency on a canvas or playback state. */
export function sampleMimoPose(
  state: Expression, visualState: Expression, elapsed: number, now: number, reduced: boolean
): Pose {
  const seconds = reduced ? 0 : Math.max(0, elapsed) / 1000;
  const breath = reduced ? 0 : Math.sin(now / 1000 * Math.PI * 2 / 3.5);
  let pose: Pose = { state, rotation: 0, footTuck: 0, x: reduced ? 0 : Math.sin(now / 1800) * 0.45, y: 0, shadowScale: 1, shadowOpacity: 0.1, scaleX: 1 - breath * 0.003, scaleY: 1 + breath * 0.007,
    headTilt: 0, headX: 0, headY: 0, faceX: 0, faceY: 0, leftEar: -0.19, rightEar: 0.19, leftEarBend: 0, rightEarBend: 0,
    leftArm: .25, rightArm: -.25, leftPawCurl: 0, rightPawCurl: 0, sparkleSpread: 0,
    leftPawFront: 0, rightPawFront: 0,
    eyeOpen: 1, eyeSmile: 0, gazeX: 0, gazeY: 0, browConcern: 0, browRaise: 0, noseTwitch: 0, mouthOpen: 0, mouthSmile: 0.8,
    blush: 0.9, sparkles: 0, thought: 0, question: 0, sleep: 0,
    emoteBob: reduced ? 0 : Math.sin(seconds * 2.2) * 3,
    emotePulse: reduced ? 1 : .96 + Math.sin(seconds * 3) * .04,
    emoteMotion: reduced ? 0 : 1,
    profile: 0, stride: 0, leftFootLift: 0, rightFootLift: 0,
    wink: 0, tears: 0, hearts: 0, anger: 0, starEyes: 0, roundMouth: 0, snoreRise: 0 };
  switch (visualState) {
    case 'idle':
    case 'blink':
      pose.leftArm = .49 + breath * .025;
      pose.rightArm = -pose.leftArm;
      break;
    case 'neutral':
      pose.scaleX = 1; pose.scaleY = 1; pose.x = 0;
      break;
    case 'breathe': {
      const inhale = (1 - Math.cos(seconds * Math.PI * 2 / 1.8)) / 2;
      pose.scaleX = 1 + inhale * .018;
      pose.scaleY = 1 + inhale * .035;
      pose.leftEar -= inhale * .04;
      pose.rightEar += inhale * .04;
      break;
    }
    case 'walk':
    case 'run': {
      const running = visualState === 'run';
      const cycle = seconds * Math.PI * 2 / (running ? .6 : .8);
      const swing = reduced ? 0 : Math.cos(cycle);
      const step = reduced ? 0 : Math.sin(cycle);
      const suspension = running && !reduced ? Math.max(0, Math.abs(step) - .42) / .58 : 0;
      const lift = suspension * suspension * 10;
      pose.profile = 1;
      pose.stride = swing * (running ? 25 : 16);
      pose.leftFootLift = Math.max(0, step) ** 2 * (running ? 17 : 9);
      pose.rightFootLift = Math.max(0, -step) ** 2 * (running ? 17 : 9);
      pose.leftArm = -.27 + swing * (running ? .72 : .42);
      pose.rightArm = -.27 - swing * (running ? .72 : .42);
      pose.leftPawCurl = running ? -.4 - step * .18 : -.12;
      pose.rightPawCurl = running ? -.4 + step * .18 : -.12;
      pose.headX = running ? 11 : 5;
      pose.headTilt = running ? .21 : .07;
      pose.scaleY *= 1 + (running ? .035 : .02) * Math.cos(cycle * 2);
      pose.headY = step * (running ? 2.5 : 1);
      pose.leftEar = -.23;
      pose.rightEar = -.30;
      pose.leftEarBend = -.06 - step * .04;
      pose.rightEarBend = -.10 - step * .05;
      pose.y = -lift;
      pose.shadowScale = 1 - lift * .017;
      pose.shadowOpacity *= 1 - suspension * .35;
      break;
    }
    case 'jump':
      if (!reduced) {
        pose = applyBodyMotion(pose, sampleHop(seconds * hopDuration / .9, 30));
        const airborne = clamp(-pose.y / 23);
        pose.eyeSmile = airborne;
        pose.mouthOpen = airborne * .6;
        pose.leftArm += airborne * .95;
        pose.rightArm -= airborne * .95;
        pose.leftPawCurl += .26 * airborne;
        pose.rightPawCurl -= .26 * airborne;
      } else pose.eyeSmile = .85;
      break;
    case 'wave': {
      const time = seconds % 1.2;
      const rise = clamp(time / .24);
      const fall = clamp((1.2 - time) / .28);
      const greet = reduced ? 1 : Math.min(rise, fall);
      const lift = greet * greet * (3 - 2 * greet);
      const flick = reduced ? 0 : Math.sin(time * Math.PI * 4 / 1.2);
      pose.rightArm -= lift * (1.75 + flick * .12);
      pose.rightPawCurl = -.14 * lift;
      pose.eyeSmile = .75;
      pose.mouthOpen = .24;
      pose.headTilt = -.045;
      break;
    }
    case 'sleep':
      pose.eyeOpen = 0;
      pose.leftEar = -1.18; pose.rightEar = 1.18;
      pose.leftEarBend = -.17; pose.rightEarBend = .17;
      pose.headY = 6;
      pose.mouthSmile = .22;
      pose.mouthOpen = .10 + Math.sin(seconds * Math.PI) ** 2 * .15;
      pose.roundMouth = 1;
      pose.snoreRise = (seconds % 3.2) / 3.2;
      pose.sleep = 1;
      break;
    case 'surprised': {
      const reaction = reduced ? 1 : clamp((.6 - seconds) / .22);
      pose.browRaise = 1.5 * reaction;
      pose.eyeOpen = 1 + .1 * reaction;
      pose.roundMouth = reaction;
      pose.mouthOpen = .65 * reaction;
      pose.leftArm += .75 * reaction; pose.rightArm -= .75 * reaction;
      pose.sparkles = reaction;
      break;
    }
    case 'sad':
    case 'cry':
      pose.browConcern = 1; pose.mouthSmile = -1;
      pose.eyeOpen = visualState === 'cry' ? .72 : .9;
      pose.gazeY = 2;
      pose.leftEar = -1.17; pose.rightEar = 1.17;
      pose.leftEarBend = -.22; pose.rightEarBend = .22;
      pose.headY = 4 + Math.sin(seconds * Math.PI * 2) * 1.4;
      pose.tears = visualState === 'cry' ? .8 + Math.sin(seconds * 9) * .2 : 0;
      break;
    case 'love':
      pose.hearts = 1;
      pose.blush = 1;
      pose.headTilt = -.08 + Math.sin(seconds * 3) * .04;
      pose.mouthSmile = 1;
      pose.leftArm = -.39; pose.rightArm = .39;
      pose.leftPawCurl = -.25; pose.rightPawCurl = .25;
      pose.leftPawFront = 1; pose.rightPawFront = 1;
      break;
    case 'wink':
      pose.wink = reduced ? 1 : clamp(seconds / .10) * clamp((.65 - seconds) / .22);
      pose.headTilt = -.08 * pose.wink;
      break;
    case 'angry':
      pose.anger = 1; pose.mouthSmile = -.9; pose.eyeOpen = .86;
      pose.leftEar = -.4; pose.rightEar = .4;
      pose.leftArm = .65; pose.rightArm = -.65;
      break;
    case 'excited':
      pose.starEyes = 1; pose.sparkles = 1; pose.mouthOpen = .9;
      pose.leftArm = 1.15; pose.rightArm = -1.15;
      pose.headY = Math.sin(seconds * 9) * 1.6;
      break;
    case 'ears': pose.leftEar -= Math.sin(seconds * 5) * 0.23; pose.rightEar += Math.sin(seconds * 5 + 1) * 0.18; pose.leftEarBend = Math.sin(seconds * 5 - 0.4) * 0.028; pose.rightEarBend = -Math.sin(seconds * 5 + 0.5) * 0.023; break;
    case 'happy': { const raise = clamp(seconds / 0.4), lower = clamp((seconds - 1.8) / 0.6); const wave = raise * raise * (3 - 2 * raise) * (1 - lower * lower * (3 - 2 * lower)); pose.eyeSmile = 1; pose.mouthOpen = 0.48; pose.rightArm = reduced ? -1.15 : -0.25 - 0.9 * wave; pose.rightPawCurl = reduced ? -0.4 : (-0.45 + Math.sin(seconds * 9 - 0.5) * 0.22) * wave; pose.sparkles = 0.5; break; }
    case 'curious': pose.headX = -1.5; pose.faceX = 1; pose.faceY = -0.5; pose.headTilt = -0.10; pose.leftEar = -0.37; pose.rightEar = 0.07; pose.browRaise = 1; pose.gazeX = 2; pose.gazeY = -1; pose.question = 1; break;
    case 'thinking': {
      const ponder = Math.sin(seconds * 2.2);
      pose.faceX = 1.3;
      pose.faceY = -1;
      pose.headTilt = 0.075 + ponder * 0.025;
      pose.eyeOpen = 0.78;
      pose.gazeX = 2;
      pose.gazeY = -2 + ponder * 0.6;
      pose.leftArm = -1.72 - ponder * .035;
      pose.leftPawCurl = -.2;
      pose.leftPawFront = 1;
      pose.rightArm = -.15;
      pose.leftEar = -0.32;
      pose.thought = 1;
      pose.browRaise = 0.65;
      pose.mouthSmile = 0.15;
      break;
    }
    case 'listening': {
      const time = Math.max(0, seconds - 0.18);
      const lean = reduced ? 0 : dampedSpring(time, 8, 4);
      pose.leftEar = -0.06;
      pose.rightEar = 0.11 + lean * 0.19;
      pose.rightEarBend = -lean * 0.10;
      pose.eyeOpen = 1.05;
      pose.headTilt = -0.055 - lean * 0.12;
      pose.headY = 0.75 + lean * 3;
      pose.faceY = 0.6;
      pose.leftArm = 2.04 + Math.sin(seconds * 2.8) * .045;
      pose.leftPawCurl = .42;
      break;
    }
    case 'talking': {
      const t = seconds % 2.4;
      const start = clamp(t / .15), stop = clamp((1.85 - t) / .2);
      const phrase = start * start * (3 - 2 * start) * stop * stop * (3 - 2 * stop);
      pose.mouthOpen = reduced ? .45 : .025 + (.5 + Math.sin(seconds * 13) * .5) * .65 * phrase;
      pose.headTilt = Math.sin(seconds * 3.2 - .3) * .018;
      pose.headY = Math.sin(seconds * 3.2) * .5;
      pose.leftArm = .93 + Math.sin(seconds * 4.8) * .17 * phrase;
      pose.rightArm = -1.03;
      pose.leftPawCurl = .14;
      pose.rightPawCurl = -.16 - Math.sin(seconds * 4.8 - .5) * .14 * phrase;
      break;
    }
    case 'concerned': pose.eyeOpen = 0.88; pose.browConcern = 1; pose.mouthSmile = -0.6; pose.leftEar = -0.72; pose.rightEar = 0.72; pose.headTilt = -0.035; break;
    case 'laughing': {
      const beat = (1 - Math.cos(seconds * 15)) / 2;
      pose.eyeSmile = 1;
      pose.mouthOpen = reduced ? 0.85 : 0.79 + beat * 0.16;
      pose.blush = 1.1;
      pose.headY = 1.25 * beat;
      pose.headTilt = 0.035 + Math.sin(seconds * 15 - 0.35) * 0.015;
      pose.scaleY *= 1 - beat * 0.022;
      pose.leftArm = 0.08;
      pose.rightArm = -0.08;
      pose.leftEarBend = -beat * 0.018;
      pose.rightEarBend = beat * 0.013;
      break;
    }
    case 'sleepy': pose.eyeOpen = 0.13; pose.leftEar = -0.48; pose.rightEar = 0.50; pose.headTilt = 0.07; pose.headY = 3; pose.mouthOpen = 0.18 + Math.max(0, Math.sin(seconds * 2)) * 0.18; pose.sleep = 1; pose.snoreRise = (seconds % 3.2) / 3.2; break;
    case 'celebrating': pose.eyeSmile = 1; pose.mouthOpen = 0.8; pose.leftArm = 1.25; pose.rightArm = -1.25; pose = applyBodyMotion(pose, celebrationMotion(seconds)); pose.rotation = Math.sin(seconds * 6) * 0.025; pose.sparkles = 1; pose.sparkleSpread = reduced ? 0 : 1 - Math.exp(-seconds * 3); pose.leftEar -= Math.sin(seconds * 10) * 0.06; pose.rightEar += Math.sin(seconds * 10) * 0.06; break;
  }
  if (!reduced && (visualState === 'idle' || visualState === 'curious')) {
    const sniffTime = (now / 1000) % 5.2;
    if (sniffTime < 0.42) pose.noseTwitch = Math.sin(sniffTime / 0.42 * Math.PI * 2) ** 2;
  }
  if (state === 'blink') { const t = seconds, close = clamp(t / 0.09), open = clamp((t - 0.13) / 0.23); pose.eyeOpen = reduced ? 0.03 : t < 0.13 ? 1 - close * close * (3 - 2 * close) * 0.98 : 0.02 + open * open * (3 - 2 * open) * 0.98; }
  if (!reduced && ['happy', 'curious', 'ears', 'celebrating'].includes(visualState)) {
    const settle = dampedSpring(seconds, 15, 7);
    pose.headTilt += settle * 0.025;
    pose.leftEarBend -= dampedSpring(Math.max(0, seconds - 0.06), 17, 6) * 0.035;
    pose.rightEarBend += dampedSpring(Math.max(0, seconds - 0.09), 15, 6) * 0.03;
    pose.leftEar -= dampedSpring(Math.max(0, seconds - 0.035), 17, 6) * 0.075;
    pose.rightEar += dampedSpring(Math.max(0, seconds - 0.06), 16, 6) * 0.06;
  }
  if (reduced) { pose.leftEarBend = 0; pose.rightEarBend = 0; pose.rotation = 0; pose.x = 0; pose.y = 0; pose.shadowScale = 1; pose.shadowOpacity = 0.1; pose.scaleX = 1; pose.scaleY = 1; }
  return pose;
}
