import { sampleHop, hopDuration, celebrationMotion, dampedSpring, type BodyMotion } from './motion.ts';
export const expressionNames = ['idle', 'blink', 'ears', 'happy', 'curious', 'thinking', 'listening', 'talking', 'concerned', 'laughing', 'sleepy', 'celebrating'] as const;
export type Expression = typeof expressionNames[number];
export interface Pose {
  state: Expression;
  rotation: number; footTuck: number; x: number; y: number; scaleX: number; scaleY: number; shadowScale: number; shadowOpacity: number;
  headTilt: number; headX: number; headY: number; faceX: number; faceY: number; leftEar: number; rightEar: number; leftEarBend: number; rightEarBend: number;
  leftArm: number; rightArm: number; rightPawCurl: number; sparkleSpread: number;
  eyeOpen: number; eyeSmile: number; gazeX: number; gazeY: number;
  browConcern: number; browRaise: number; noseTwitch: number; mouthOpen: number; mouthSmile: number;
  blush: number; sparkles: number; thought: number; sleep: number;
}
export interface Snapshot { pose: Pose; previous: Pose | null; blend: number; reducedMotion: boolean }
interface Override { state: Expression; until: number }
const transitionDuration = 240;
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
export function interpolatePoses(previous: Pose, next: Pose, progress: number): Pose {
  const t = clamp(progress);
  const result = { ...next };
  for (const key of Object.keys(next) as (keyof Pose)[]) {
    if (key === 'state') continue;
    // Face leads, head follows, soft extremities arrive last. Bounded easing
    // preserves the physical hop shared by both endpoints.
    const delay = key.includes('EarBend') ? 0.22 : key.includes('Ear') ? 0.13 : key.startsWith('head') ? 0.07 : 0;
    const phase = clamp((t - delay) / (1 - delay));
    const ease = phase * phase * (3 - 2 * phase);
    result[key] = previous[key] + (next[key] - previous[key]) * ease;
  }
  return result;
}
export class MascotController {
  private base: Expression = 'idle';
  private active: Expression = 'idle';
  private enteredAt: number;
  private previous: Pose | null = null;
  private transitionAt: number;
  private override: Override | null = null;
  private taps: number[] = [];
  private hopAt: number | null = null;
  private queuedHop = false;
  private hopCount = 0;
  private hopHeight = 26;
  private attention = { fromX: 0, fromY: 0, x: 0, y: 0, at: 0, until: 0 };
  private reduced = false;
  private random: () => number;
  private nextBlink: number;
  private nextIdle: number;
  constructor({ now = 0, random = Math.random }: { now?: number; random?: () => number } = {}) {
    this.enteredAt = now; this.transitionAt = now; this.random = random;
    this.nextBlink = now + this.between(3000, 6000); this.nextIdle = now + this.between(8000, 15000);
  }
  private between(min: number, max: number) { return min + this.random() * (max - min); }
  setState(state: Expression, now: number) {
    if (!expressionNames.includes(state) || this.base === state) return;
    const outgoing = this.capturePose(now);
    this.base = state; this.override = null;
    this.nextBlink = now + this.between(3000, 6000); this.nextIdle = now + this.between(8000, 15000);
    this.change(state, now, false, outgoing);
  }
  setReducedMotion(reduced: boolean, now: number) {
    this.reduced = reduced;
    if (reduced) { this.hopAt = null; this.queuedHop = false; this.previous = null; this.clearLook(now); }
    this.nextBlink = now + this.between(3000, 6000); this.nextIdle = now + this.between(8000, 15000);
  }
  play(state: Expression, now: number, duration = state === 'blink' ? 520 : 1500) {
    this.override = { state, until: now + duration }; this.change(state, now, true);
  }
  tap(now: number) {
    if (this.override?.state === 'laughing' && now < this.override.until) { this.override.until = now + 1500; return; }
    this.taps = this.taps.filter(time => now - time < 1100); this.taps.push(now);
    this.advanceHop(now);
    if (!this.reduced) {
      if (this.hopAt === null) this.startHop(now);
      else this.queuedHop = true;
    }
    if (this.taps.length >= 3) { this.queuedHop = false; this.play('laughing', now, 1500); this.taps = []; }
    else if (!['thinking', 'talking', 'listening'].includes(this.base)) this.play('happy', now, 1000);
  }
  reset(now: number) {
    this.override = null; this.taps = []; this.hopAt = null; this.queuedHop = false; this.hopCount = 0; this.clearLook(now); this.base = 'idle';
    this.change('idle', now, true); this.nextBlink = now + this.between(3000, 6000); this.nextIdle = now + this.between(8000, 15000);
  }
  celebrate(now: number) { this.play('celebrating', now, 2200); }
  get nextChangeAt(): number | null { return this.override?.until ?? null; }
  lookAt(x: number, y: number, now: number) {
    if (this.reduced || !Number.isFinite(x) || !Number.isFinite(y)) return;
    x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y));
    if (Math.hypot(x - this.attention.x, y - this.attention.y) < 0.025) return;
    const current = this.attentionAt(now);
    this.attention = { fromX: current.x, fromY: current.y, x, y, at: now, until: now + 1600 };
  }
  clearLook(now: number) {
    if (this.attention.x === 0 && this.attention.y === 0) return;
    const current = this.attentionAt(now);
    this.attention = { fromX: current.x, fromY: current.y, x: 0, y: 0, at: now, until: now + 250 };
  }
  private attentionAt(now: number) {
    const ease = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };
    const approach = ease((now - this.attention.at) / 200);
    const release = 1 - ease((now - this.attention.until) / 450);
    return { x: (this.attention.fromX + (this.attention.x - this.attention.fromX) * approach) * release,
      y: (this.attention.fromY + (this.attention.y - this.attention.fromY) * approach) * release };
  }
  private addAttention(pose: Pose, now: number): Pose {
    const state = pose.state === 'blink' ? this.base : pose.state;
    if (this.reduced || !['idle', 'listening', 'curious'].includes(state)) return pose;
    const attention = this.attentionAt(now);
    return { ...pose, gazeX: pose.gazeX + attention.x * 1.8, gazeY: pose.gazeY + attention.y * 1.1,
      headX: pose.headX + attention.x * 1.6, faceX: pose.faceX + attention.x * 1.5, faceY: pose.faceY + attention.y * 0.65,
      headTilt: pose.headTilt + attention.x * 0.025 };
  }
  private startHop(now: number) {
    this.hopAt = now; this.hopHeight = [24, 22, 25][this.hopCount++ % 3];
  }
  private advanceHop(now: number) {
    if (this.hopAt === null) return;
    if (now - this.hopAt >= hopDuration) {
      if (this.queuedHop) { this.startHop(this.hopAt + hopDuration); this.queuedHop = false; }
      else this.hopAt = null;
      if (this.hopAt !== null && now - this.hopAt >= hopDuration) this.hopAt = null;
    }
  }
  private addMotion(pose: Pose, motion: BodyMotion): Pose {
    return { ...pose,
      y: Math.min(0, pose.y + motion.lift),
      footTuck: Math.max(pose.footTuck, motion.tuck),
      scaleY: pose.scaleY * (1 + motion.squash), scaleX: pose.scaleX / Math.sqrt(1 + motion.squash),
      headY: pose.headY + motion.headLag,
      leftEar: pose.leftEar - motion.earLag, rightEar: pose.rightEar + motion.earLag * 0.82,
      leftEarBend: pose.leftEarBend + motion.earLag * 0.8, rightEarBend: pose.rightEarBend - motion.earLag * 0.65,
      leftArm: pose.leftArm + motion.armSwing, rightArm: pose.rightArm - motion.armSwing,
      shadowScale: pose.shadowScale * motion.shadowScale, shadowOpacity: pose.shadowOpacity * motion.shadowOpacity / 0.1,
    };
  }
  private capturePose(now: number): Pose {
    const pose = this.makePose(this.active, this.enteredAt, now);
    return this.previous && !this.reduced ? interpolatePoses(this.previous, pose, clamp((now - this.transitionAt) / transitionDuration)) : pose;
  }
  private change(state: Expression, now: number, restart = false, outgoing?: Pose) {
    if (this.active === state && !restart) return;
    this.previous = outgoing ?? this.capturePose(now);
    this.active = state; this.enteredAt = now; this.transitionAt = now;
  }
  sample(now: number): Snapshot {
    this.advanceHop(now);
    if (this.override && now >= this.override.until) { this.override = null; this.change(this.base, now); }
    if (!this.reduced && !this.override) {
      const canBlink = ['idle', 'happy', 'curious', 'listening', 'concerned'].includes(this.base);
      if (canBlink && now >= this.nextBlink) { this.play('blink', now, 520); this.nextBlink = now + this.between(3300, 6200); }
      else if (this.base === 'idle' && now >= this.nextIdle) {
        const choices: Expression[] = ['ears', 'curious', 'happy', 'sleepy'];
        this.play(choices[Math.min(choices.length - 1, Math.floor(this.random() * choices.length))], now, 1800);
        this.nextIdle = now + this.between(11000, 19000);
      }
    }
    const pose = this.addAttention(this.makePose(this.active, this.enteredAt, now), now);
    const blend = this.reduced ? 1 : clamp((now - this.transitionAt) / transitionDuration);
    const hop = !this.reduced && this.hopAt !== null ? sampleHop(now - this.hopAt, this.hopHeight) : null;
    // Apply the same physical trajectory to both morph endpoints. Changing an
    // expression while airborne must not interpolate Mimo back to the floor.
    return { pose: hop ? this.addMotion(pose, hop) : pose,
      previous: blend < 1 && this.previous ? (hop ? this.addMotion(this.addAttention(this.previous, now), hop) : this.addAttention(this.previous, now)) : null,
      blend, reducedMotion: this.reduced };
  }
  private makePose(state: Expression, startedAt: number, now: number): Pose {
    const seconds = this.reduced ? 0 : Math.max(0, (now - startedAt) / 1000);
    const breath = this.reduced ? 0 : Math.sin(now / 1000 * Math.PI * 2 / 3.5);
    const visualState = state === 'blink' && this.base !== 'blink' ? this.base : state;
    let pose: Pose = { state, rotation: 0, footTuck: 0, x: this.reduced ? 0 : Math.sin(now / 1800) * 0.45, y: 0, shadowScale: 1, shadowOpacity: 0.1, scaleX: 1 - breath * 0.003, scaleY: 1 + breath * 0.007,
      headTilt: 0, headX: 0, headY: 0, faceX: 0, faceY: 0, leftEar: -0.19, rightEar: 0.19, leftEarBend: 0, rightEarBend: 0, leftArm: 0.25, rightArm: -0.25, rightPawCurl: 0, sparkleSpread: 0,
      eyeOpen: 1, eyeSmile: 0, gazeX: 0, gazeY: 0, browConcern: 0, browRaise: 0, noseTwitch: 0, mouthOpen: 0, mouthSmile: 0.8,
      blush: 0.9, sparkles: 0, thought: 0, sleep: 0 };
    switch (visualState) {
      case 'ears': pose.leftEar -= Math.sin(seconds * 5) * 0.23; pose.rightEar += Math.sin(seconds * 5 + 1) * 0.18; pose.leftEarBend = Math.sin(seconds * 5 - 0.4) * 0.028; pose.rightEarBend = -Math.sin(seconds * 5 + 0.5) * 0.023; break;
      case 'happy': { const raise = clamp(seconds / 0.4), lower = clamp((seconds - 1.8) / 0.6); const wave = raise * raise * (3 - 2 * raise) * (1 - lower * lower * (3 - 2 * lower)); pose.eyeSmile = 1; pose.mouthOpen = 0.48; pose.rightArm = this.reduced ? -1.15 : -0.25 - 0.9 * wave; pose.rightPawCurl = this.reduced ? -0.4 : (-0.45 + Math.sin(seconds * 9 - 0.5) * 0.22) * wave; pose.sparkles = 0.5; break; }
      case 'curious': pose.headX = -1.5; pose.faceX = 1; pose.faceY = -0.5; pose.headTilt = -0.10; pose.leftEar = -0.37; pose.rightEar = 0.07; pose.browRaise = 1; pose.gazeX = 2; pose.gazeY = -1; pose.thought = 0.6; break;
      case 'thinking': {
        const ponder = Math.sin(seconds * 2.2);
        pose.faceX = 1.3;
        pose.faceY = -1;
        pose.headTilt = 0.075 + ponder * 0.025;
        pose.eyeOpen = 0.78;
        pose.gazeX = 2;
        pose.gazeY = -2 + ponder * 0.6;
        pose.rightArm = 1.15 + ponder * 0.04;
        pose.rightPawCurl = 0.55;
        pose.leftEar = -0.32;
        pose.thought = 1;
        pose.browRaise = 0.65;
        pose.mouthSmile = 0.15;
        break;
      }
      case 'listening': {
        const time = Math.max(0, seconds - 0.18);
        const lean = this.reduced ? 0 : dampedSpring(time, 8, 4);
        pose.leftEar = -0.06;
        pose.rightEar = 0.11 + lean * 0.19;
        pose.rightEarBend = -lean * 0.10;
        pose.eyeOpen = 1.05;
        pose.headTilt = -0.055 - lean * 0.12;
        pose.headY = 0.75 + lean * 3;
        pose.faceY = 0.6;
        break;
      }
      case 'talking': { const t = seconds % 2.4, start = clamp(t / 0.15), stop = clamp((1.85 - t) / 0.2); const phrase = start * start * (3 - 2 * start) * stop * stop * (3 - 2 * stop); pose.mouthOpen = this.reduced ? 0.45 : 0.025 + (0.5 + Math.sin(seconds * 13) * 0.5) * 0.65 * phrase; pose.headTilt = Math.sin(seconds * 3.2 - 0.3) * 0.018; pose.headY = Math.sin(seconds * 3.2) * 0.5; break; }
      case 'concerned': pose.eyeOpen = 0.88; pose.browConcern = 1; pose.mouthSmile = -0.6; pose.leftEar = -0.72; pose.rightEar = 0.72; pose.headTilt = -0.035; break;
      case 'laughing': {
        const beat = (1 - Math.cos(seconds * 15)) / 2;
        pose.eyeSmile = 1;
        pose.mouthOpen = this.reduced ? 0.85 : 0.79 + beat * 0.16;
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
      case 'sleepy': pose.eyeOpen = 0.13; pose.leftEar = -0.48; pose.rightEar = 0.50; pose.headTilt = 0.07; pose.headY = 3; pose.mouthOpen = 0.18 + Math.max(0, Math.sin(seconds * 2)) * 0.18; pose.sleep = 1; break;
      case 'celebrating': pose.eyeSmile = 1; pose.mouthOpen = 0.8; pose.leftArm = 1.25; pose.rightArm = -1.25; pose = this.addMotion(pose, celebrationMotion(seconds)); pose.rotation = Math.sin(seconds * 6) * 0.025; pose.sparkles = 1; pose.sparkleSpread = this.reduced ? 0 : 1 - Math.exp(-seconds * 3); pose.leftEar -= Math.sin(seconds * 10) * 0.06; pose.rightEar += Math.sin(seconds * 10) * 0.06; break;
    }
    if (!this.reduced && (visualState === 'idle' || visualState === 'curious')) {
      const sniffTime = (now / 1000) % 5.2;
      if (sniffTime < 0.42) pose.noseTwitch = Math.sin(sniffTime / 0.42 * Math.PI * 2) ** 2;
    }
    if (state === 'blink') { const t = seconds % 1.8, close = clamp(t / 0.09), open = clamp((t - 0.13) / 0.23); pose.eyeOpen = this.reduced ? 0.03 : t < 0.13 ? 1 - close * close * (3 - 2 * close) * 0.98 : 0.02 + open * open * (3 - 2 * open) * 0.98; }
    if (!this.reduced && ['happy', 'curious', 'ears', 'celebrating'].includes(visualState)) {
      const settle = dampedSpring(seconds, 15, 7);
      pose.headTilt += settle * 0.025;
      pose.leftEarBend -= dampedSpring(Math.max(0, seconds - 0.06), 17, 6) * 0.035;
      pose.rightEarBend += dampedSpring(Math.max(0, seconds - 0.09), 15, 6) * 0.03;
      pose.leftEar -= dampedSpring(Math.max(0, seconds - 0.035), 17, 6) * 0.075;
      pose.rightEar += dampedSpring(Math.max(0, seconds - 0.06), 16, 6) * 0.06;
    }
    if (this.reduced) { pose.leftEarBend = 0; pose.rightEarBend = 0; pose.rotation = 0; pose.x = 0; pose.y = 0; pose.shadowScale = 1; pose.shadowOpacity = 0.1; pose.scaleX = 1; pose.scaleY = 1; }
    return pose;
  }
}
