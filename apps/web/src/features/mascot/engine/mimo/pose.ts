import { sampleHop, msPerSecond, celebrationMotion, dampedSpring, track, type BodyMotion } from '../motion.ts';
import { mimoGeometry } from './minimal.ts';
import { blendTouchAngle } from './paws.ts';
import type { Expression, Pose } from './rig.ts';

export const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));

// A short inhale, a longer exhale, then a pause at the bottom of the breath.
const restingBreath = track([0, 0], [1.56, 1], [1.85, 1], [4.1, 0]);
const waveLift = track([0, 0], [.07, -.05], [.31, 1], [.93, 1], [1.16, 0]);
const waveFlick = track([0, 0], [.31, 1], [.49, -.7], [.66, .9], [.81, -.55], [1, .38], [1.2, 0]);
// The cheek squeeze lands at the top of the tap hop. On its own, the
// same gesture has a grounded dip, stretch and small answering bounce.
const happyLift = track([0, 0], [.08, 0], [.37, 1], [.9, 1], [1.32, 0]);
const happyBounce = track([0, 0], [.11, -.68], [.32, 1], [.61, -.63], [.78, .42], [1.09, 0]);
const happyGrin = track([0, .15], [.11, .28], [.32, 1], [.56, .92], [.76, 1], [1.4, .53]);
const happyEyes = track([0, 0], [.11, 0], [.24, 1], [.93, 1], [1.16, 0]);
const happyTilt = track([0, 0], [.13, .035], [.46, -.12], [.85, .072], [1.42, -.055]);
const happySparkles = track([0, 0], [.18, 0], [.34, 1], [.63, 1], [1.05, 0]);
const happySquint = track([0, 0], [1.25, 0], [1.42, 1], [1.76, 1], [1.97, 0]);
const syllables = track(
  [0, 0], [.14, .51], [.24, .1], [.39, .82], [.55, .2], [.65, .47], [.79, 0],
  [.95, 0], [1.08, .54], [1.22, .12], [1.4, .76], [1.62, .05], [1.79, .42], [1.97, 0],
);
const vowels = track([0, 0], [.56, 0], [.65, .54], [.81, 0], [1.25, 0], [1.38, .38], [1.62, 0]);
const emphasis = track([0, 0], [.28, -.45], [.49, 1], [.88, 0], [1.14, -.38], [1.46, .8], [2.16, 0]);
const glance = track([0, 0], [1.1, 0], [1.32, 1], [2.56, 1], [2.94, 0]);
const blink = track([0, 1], [.09, 0], [.13, 0], [.36, 1]);
const wink = track([0, 0], [.1, 1], [.43, 1], [.65, 0]);
export function blinkOpenness(age: number): number {
  return blink(age / msPerSecond.ambient);
}
export function winkAmount(age: number) {
  return wink(age / msPerSecond.gesture);
}
export function interpolatePoses(previous: Pose, next: Pose, progress: number): Pose {
  const t = clamp(progress);
  const result = { ...next };
  if (t === 1) return result;
  for (const key of Object.keys(next) as (keyof Pose)[]) {
    if (key === 'state') continue;
    // Face leads, head follows, soft extremities arrive last. Bounded easing
    // preserves the physical hop shared by both endpoints.
    const isArm = key.endsWith('Arm') || key.endsWith('Elbow') || key.endsWith('PawCurl');
    const follow = key.endsWith('PawCurl') ? .18 : key.endsWith('Elbow') ? .09 : 0;
    const delay = key.includes('EarBend') ? 0.22 : key.includes('Ear') ? 0.13 : key.startsWith('head') ? 0.07
      : isArm ? follow + (next.state === 'thinking' ? .1 : 0)
      : key === 'mouthOpen' && previous.state === 'thinking' && next.state === 'talking' ? .32
      : 0;
    const phase = clamp((t - delay) / (1 - delay));
    const ease = phase * phase * (3 - 2 * phase);
    result[key] = previous[key] + (next[key] - previous[key]) * ease;
  }
  result.leftTouchAngle = blendTouchAngle(previous, next, result, t * t * (3 - 2 * t));
  return result;
}

export function applyBodyMotion(pose: Pose, motion: BodyMotion): Pose {
  const pawFollow = motion.earLag * 1.4 - motion.armSwing * .8;
  return { ...pose,
    y: Math.min(0, pose.y + motion.lift),
    footTuck: Math.max(pose.footTuck, motion.tuck),
    scaleY: pose.scaleY * (1 + motion.squash), scaleX: pose.scaleX / Math.sqrt(1 + motion.squash),
    headY: pose.headY + motion.headLag,
    leftEar: pose.leftEar - motion.earLag - motion.tuck * .16,
    rightEar: pose.rightEar + motion.earLag * .82 + motion.tuck * .16,
    leftEarBend: pose.leftEarBend + motion.earLag * 0.8, rightEarBend: pose.rightEarBend - motion.earLag * 0.65,
    leftArm: pose.leftArm + motion.armSwing, rightArm: pose.rightArm - motion.armSwing,
    leftElbow: pose.leftElbow + motion.tuck * .23, rightElbow: pose.rightElbow + motion.tuck * .23,
    leftPawCurl: pose.leftPawCurl + pawFollow, rightPawCurl: pose.rightPawCurl - pawFollow,
    shadowScale: pose.shadowScale * motion.shadowScale, shadowOpacity: pose.shadowOpacity * motion.shadowOpacity / 0.1,
  };
}

/** Sample a character action independently of the renderer. */
export function sampleMimoPose(
  state: Expression, visualState: Expression, elapsed: number, now: number, reduced: boolean
): Pose {
  const rate = visualState === 'talking' ? msPerSecond.speech
    : visualState === 'walk' || visualState === 'run' ? msPerSecond.gait
    : msPerSecond.gesture;
  const seconds = reduced ? 0 : Math.max(0, elapsed) / rate;
  const ambient = reduced ? 0 : now / msPerSecond.ambient;
  const resting = visualState === 'idle' || visualState === 'blink';
  const cycle = ambient % 4.6;
  const breath = resting ? restingBreath(cycle) : Math.sin(ambient / 3.5 * Math.PI * 2);
  const followBreath = reduced ? 0 : resting ? restingBreath(cycle - .16) : Math.sin(ambient / 3.5 * Math.PI * 2 - .4);
  let pose: Pose = { state, rotation: 0, footTuck: 0, x: Math.sin(ambient / 1.8) * 0.45, y: 0, shadowScale: 1, shadowOpacity: 0.1, scaleX: 1 - breath * 0.003, scaleY: 1 + breath * 0.007,
    headTilt: 0, headX: 0, headY: 0, faceX: 0, faceY: 0, leftEar: -0.19, rightEar: 0.19, leftEarBend: 0, rightEarBend: 0,
    leftArm: .25, rightArm: -.25, leftElbow: -.82, rightElbow: -.82,
    leftPawCurl: -.18, rightPawCurl: .18, sparkleSpread: 0,
    leftPawFront: 0, rightPawFront: 0, leftTouchAngle: 0, wave: 0, cheekPress: 0, grin: 0,
    eyeOpen: 1, eyeSmile: 0, gazeX: 0, gazeY: 0, browConcern: 0, browRaise: 0, noseTwitch: 0, mouthOpen: 0, mouthSmile: 0.8,
    blush: 0.9, sparkles: 0, thought: 0, question: 0, sleep: 0,
    emotePhase: ambient * 5, surprise: 0,
    emoteBob: reduced ? 0 : Math.sin(seconds * 2.2) * 3,
    emotePulse: reduced ? 1 : .96 + Math.sin(seconds * 3) * .04,
    emoteMotion: reduced ? 0 : 1,
    profile: 0, stride: 0, leftFootLift: 0, rightFootLift: 0,
    wink: 0, tears: 0, hearts: 0, anger: 0, starEyes: 0, roundMouth: 0, snoreRise: 0 };
  switch (visualState) {
    case 'idle':
    case 'blink':
      pose.x = 0;
      pose.scaleX = 1 + breath * .007;
      pose.scaleY = 1 + breath * .012;
      pose.headY -= .65 * followBreath;
      pose.headTilt -= .014 * followBreath;
      pose.leftEar -= followBreath * .035;
      pose.rightEar += followBreath * .02;
      pose.leftArm = .5 + breath * .036;
      pose.rightArm = -.46 - breath * .03;
      pose.leftElbow = -.58 + followBreath * .06;
      pose.rightElbow = -.55 + followBreath * .045;
      pose.leftPawCurl = -.28 - followBreath * .05;
      pose.rightPawCurl = .31 + followBreath * .06;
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
      pose.leftArm += inhale * .38;
      pose.rightArm -= inhale * .38;
      pose.leftElbow += inhale * .32;
      pose.rightElbow += inhale * .32;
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
      pose.leftArm = -.18 - swing * (running ? .94 : .62);
      pose.rightArm = -.18 + swing * (running ? .94 : .62);
      pose.leftElbow = -(running ? 1.42 : .76) - step * .26;
      pose.rightElbow = (running ? 1.42 : .76) - step * .26;
      pose.leftPawCurl = -.12 + step * .21;
      pose.rightPawCurl = -.12 - step * .21;
      pose.headX = running ? 11 : 5;
      pose.headTilt = running ? .21 : .07;
      pose.scaleY *= 1 + (running ? .035 : .02) * Math.cos(cycle * 2);
      pose.headY = step * (running ? 2.5 : 1);
      pose.leftEar = running ? -.64 : -.27;
      pose.rightEar = running ? -.47 : -.18;
      pose.leftEarBend = -.06 - step * .04;
      pose.rightEarBend = -.10 - step * .05;
      pose.y = -lift;
      pose.shadowScale = 1 - lift * .017;
      pose.shadowOpacity *= 1 - suspension * .35;
      break;
    }
    case 'jump':
      if (!reduced) {
        pose = applyBodyMotion(pose, sampleHop(elapsed, 30));
        const airborne = clamp(-pose.y / 23);
        pose.eyeSmile = airborne;
        pose.mouthOpen = airborne * .6;
        pose.leftArm += airborne * .95;
        pose.rightArm -= airborne * .95;
        pose.leftElbow += 1.02 * airborne;
        pose.rightElbow += .93 * airborne;
        pose.leftPawCurl += .26 * airborne;
        pose.rightPawCurl -= .26 * airborne;
      } else pose.eyeSmile = .85;
      break;
    case 'wave': {
      const time = seconds % 1.2;
      const lift = reduced ? 1 : waveLift(time);
      const flick = reduced ? 0 : waveFlick(time);
      const follow = reduced ? 0 : waveFlick(time - .065);
      pose.wave = clamp(lift);
      pose.rightArm -= lift * (1.49 + flick * .13);
      pose.rightElbow += lift * (2.06 + flick * .32);
      pose.rightPawCurl -= lift * (.55 + follow * .42);
      pose.leftArm += lift * .14;
      pose.eyeSmile = 1;
      pose.mouthOpen = .44 + .16 * lift;
      pose.headTilt = -.05 - lift * .045 - follow * .02;
      pose.headY = -lift * 1.5 + follow * .8;
      pose.leftEar -= lift * .1;
      pose.rightEarBend = lift * (.05 + follow * .06);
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
      pose.leftArm = -.22;
      pose.rightArm = .18;
      pose.leftElbow = pose.rightElbow = -1.08 - breath * .12;
      break;
    case 'surprised': {
      const reaction = reduced ? 1 : clamp((.6 - seconds) / .22);
      pose.surprise = reaction;
      pose.browRaise = 1.5 * reaction;
      pose.eyeOpen = 1 + .1 * reaction;
      pose.roundMouth = reaction;
      pose.mouthOpen = .65 * reaction;
      pose.leftArm += .75 * reaction; pose.rightArm -= .75 * reaction;
      pose.leftElbow += 1.47 * reaction; pose.rightElbow += 1.47 * reaction;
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
      pose.leftArm = .06; pose.rightArm = -.11;
      pose.leftElbow = pose.rightElbow = -.47 - pose.tears * .61;
      pose.leftPawCurl = -.28; pose.rightPawCurl = .36;
      break;
    case 'love':
      pose.hearts = 1;
      pose.blush = 1;
      pose.headTilt = -.08 + Math.sin(seconds * 3) * .04;
      pose.mouthSmile = 1;
      pose.leftArm = -.49; pose.rightArm = .49;
      pose.leftElbow = pose.rightElbow = -1.6 - breath * .08;
      pose.leftPawCurl = -.42; pose.rightPawCurl = .42;
      break;
    case 'wink':
      pose.wink = reduced ? 1 : winkAmount(elapsed);
      pose.headTilt = -.08 * pose.wink;
      pose.rightElbow -= .32 * pose.wink;
      break;
    case 'angry':
      pose.anger = 1; pose.mouthSmile = -.9; pose.eyeOpen = .86;
      pose.leftEar = -.4; pose.rightEar = .4;
      pose.leftArm = .65; pose.rightArm = -.65;
      pose.leftElbow = pose.rightElbow = -1.93;
      pose.leftPawCurl = -.5; pose.rightPawCurl = .5;
      break;
    case 'excited':
      pose.starEyes = 1; pose.sparkles = 1; pose.mouthOpen = .9;
      pose.leftArm = 1.2; pose.rightArm = -1.24;
      pose.leftElbow = .87 + Math.sin(seconds * 9) * .28;
      pose.rightElbow = .94 - Math.sin(seconds * 9) * .28;
      pose.leftPawCurl = .26; pose.rightPawCurl = -.26;
      pose.headY = Math.sin(seconds * 9) * 1.6;
      break;
    case 'ears':
      pose.leftEar -= Math.sin(seconds * 5) * .23;
      pose.rightEar += Math.sin(seconds * 5 + 1) * .18;
      pose.leftEarBend = Math.sin(seconds * 5 - .4) * .028;
      pose.rightEarBend = -Math.sin(seconds * 5 + .5) * .023;
      pose.leftElbow += .12 * Math.sin(seconds * 5 - .8);
      pose.rightElbow += .12 * Math.sin(seconds * 5 + .2);
      break;
    case 'happy': {
      const t = reduced ? .46 : seconds;
      const lift = happyLift(t);
      const bounce = happyBounce(t);
      const held = Math.max(0, t - 1.32);
      const sway = Math.sin(held * 2.5);
      const squint = happySquint(held % 3.7);
      pose.cheekPress = lift;
      pose.leftTouchAngle = mimoGeometry.arm.cheekAngle * lift;
      pose.leftArm = .25 + lift * 2.31;
      pose.rightArm = -.25 - happyLift(t - .035) * 2.31;
      pose.leftElbow += happyLift(t - .015) * 2.38;
      pose.rightElbow += happyLift(t - .04) * 2.38;
      pose.leftPawCurl += happyLift(t - .07) * .4;
      pose.rightPawCurl -= happyLift(t - .095) * .4;
      pose.grin = happyGrin(t) + .3 * squint;
      pose.eyeSmile = happyEyes(t) + squint;
      pose.browRaise = .65 * pose.grin;
      pose.mouthOpen = pose.grin * (.83 + .09 * bounce + .07 * sway);
      pose.blush = 1;
      pose.scaleY *= 1 + bounce * .037;
      pose.scaleX *= 1 - bounce * .021;
      pose.headY = -2.6 * happyBounce(t - .048) + squint * 1.6;
      pose.headTilt = happyTilt(t) + sway * .034;
      pose.headX = pose.headTilt * 21;
      pose.leftEar -= .16 * happyBounce(t - .055) + squint * .09;
      pose.rightEar += .23 * happyBounce(t - .105);
      pose.leftEarBend = -.13 * happyBounce(t - .12);
      pose.rightEarBend = .15 * happyBounce(t - .17);
      pose.rightEar += .32 * dampedSpring(t - .82, 20, 6);
      pose.sparkles = happySparkles(t);
      pose.sparkleSpread = clamp((t - .18) / .87);
      break;
    }
    case 'curious':
      pose.headX = -1.5; pose.faceX = 1; pose.faceY = -.5; pose.headTilt = -.1;
      pose.leftEar = -.37; pose.rightEar = .07; pose.browRaise = 1;
      pose.gazeX = 2; pose.gazeY = -1; pose.question = 1;
      pose.leftArm = .38 + breath * .04; pose.rightArm = .08;
      pose.rightElbow = -1.1 - followBreath * .09;
      pose.rightPawCurl = .36;
      break;
    case 'thinking': {
      const ponder = Math.sin(seconds * 2.2);
      const look = glance(seconds % 4.1);
      pose.faceX = 1.3 - 2.3 * look;
      pose.faceY = -1;
      pose.headTilt = 0.075 + ponder * 0.025;
      pose.eyeOpen = 0.78;
      pose.gazeX = 2 - 4 * look;
      pose.gazeY = -2 + ponder * 0.6;
      pose.leftArm = -1.78 - ponder * .035;
      pose.leftElbow = -1.82 - ponder * .09;
      pose.leftPawCurl = -.1;
      pose.leftPawFront = 1;
      pose.leftTouchAngle = -2.78;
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
      pose.leftArm = 2.08;
      pose.leftElbow = 1.6 + Math.sin(seconds * 2.8) * .09;
      pose.leftPawCurl = .33;
      pose.leftPawFront = 1;
      pose.leftTouchAngle = 3.18;
      break;
    }
    case 'talking': {
      const t = seconds % 2.4;
      const nod = emphasis(t);
      pose.mouthOpen = reduced ? .45 : syllables(t);
      pose.roundMouth = vowels(t);
      pose.headTilt = nod * .038;
      pose.headY = nod * 2.4;
      pose.browRaise = syllables(t) * .5;
      pose.leftEarBend = -emphasis(t - .08) * .07;
      pose.rightEarBend = emphasis(t - .12) * .05;
      pose.leftArm = .64 + nod * .34;
      pose.rightArm = -1.03;
      pose.leftElbow = -.87 + emphasis(t - .055) * .49;
      pose.rightElbow = .62 + emphasis(t - .06) * .45;
      pose.leftPawCurl = -.3 + emphasis(t - .12) * .24;
      pose.rightPawCurl = -.37 - emphasis(t - .12) * .2;
      break;
    }
    case 'concerned':
      pose.eyeOpen = .88; pose.browConcern = 1; pose.mouthSmile = -.6;
      pose.leftEar = -.72; pose.rightEar = .72; pose.headTilt = -.035;
      pose.leftArm = -.25; pose.rightArm = .18;
      pose.leftElbow = -1.45 - followBreath * .11; pose.rightElbow = -1.08;
      pose.leftPawCurl = -.52; pose.rightPawCurl = .36;
      break;
    case 'laughing': {
      const beat = (1 - Math.cos(seconds * 15)) / 2;
      pose.eyeSmile = 1;
      pose.mouthOpen = reduced ? 0.85 : 0.79 + beat * 0.16;
      pose.blush = 1.1;
      pose.headY = 1.25 * beat;
      pose.headTilt = 0.035 + Math.sin(seconds * 15 - 0.35) * 0.015;
      pose.scaleY *= 1 - beat * 0.022;
      pose.leftArm = -.16; pose.rightArm = .13;
      pose.leftElbow = -1.17 - beat * .28;
      pose.rightElbow = -1.25 - beat * .25;
      pose.leftPawCurl = -.42; pose.rightPawCurl = .42;
      pose.leftEarBend = -beat * 0.018;
      pose.rightEarBend = beat * 0.013;
      break;
    }
    case 'sleepy':
      pose.eyeOpen = .13; pose.leftEar = -.48; pose.rightEar = .5;
      pose.headTilt = .07; pose.headY = 3; pose.mouthOpen = .18 + Math.max(0, Math.sin(seconds * 2)) * .18;
      pose.sleep = 1; pose.snoreRise = (seconds % 3.2) / 3.2;
      pose.leftArm = .13; pose.rightArm = -.08;
      pose.leftElbow = -.37 + followBreath * .07; pose.rightElbow = -.53 + followBreath * .08;
      break;
    case 'celebrating': pose.eyeSmile = 1; pose.mouthOpen = 0.8; pose.leftArm = 1.43; pose.rightArm = -1.43; pose.leftElbow = .65; pose.rightElbow = .73; pose.leftPawCurl = .14; pose.rightPawCurl = -.14; pose = applyBodyMotion(pose, celebrationMotion(seconds)); pose.rotation = Math.sin(seconds * 6) * 0.025; pose.sparkles = 1; pose.sparkleSpread = reduced ? 0 : 1 - Math.exp(-seconds * 3); pose.leftEar -= Math.sin(seconds * 10) * 0.06; pose.rightEar += Math.sin(seconds * 10) * 0.06; break;
  }
  const sniffTime = ambient % 5.2;
  if (!reduced && sniffTime < .42 && visualState === 'curious') {
    pose.noseTwitch = Math.sin(sniffTime / .42 * Math.PI * 2) ** 2;
  }
  if (state === 'blink') pose.eyeOpen *= reduced ? 0 : blinkOpenness(elapsed);
  if (!reduced && ['curious', 'ears', 'celebrating'].includes(visualState)) {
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
