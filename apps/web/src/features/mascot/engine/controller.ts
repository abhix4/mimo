import { sampleHop, hopDuration } from './motion.ts';
import { applyBodyMotion, clamp, dialogueTransitions, interpolatePoses, sampleMimoPose } from './mimo/pose.ts';
import { expressionNames, oneShotDurations, type Expression, type Pose } from './mimo/rig.ts';

export { expressionNames, oneShotDurations } from './mimo/rig.ts';
export type { Expression, Pose } from './mimo/rig.ts';
export { interpolatePoses } from './mimo/pose.ts';

export interface Snapshot { pose: Pose; previous: Pose | null; blend: number; reducedMotion: boolean }
interface Override { state: Expression; until: number }
const defaultTransitionDuration = 240;
export class MascotController {
  private base: Expression = 'idle';
  private active: Expression = 'idle';
  private enteredAt: number;
  private previous: Pose | null = null;
  private transitionAt: number;
  private transitionDuration = defaultTransitionDuration;
  private loopDelay = 0;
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
  play(state: Expression, now: number, duration = (oneShotDurations as Partial<Record<Expression, number>>)[state] ?? 1500) {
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
  private capturePose(now: number): Pose {
    const pose = this.makePose(now);
    return this.previous && !this.reduced ? interpolatePoses(this.previous, pose, this.transitionProgress(now)) : pose;
  }
  private transitionProgress(now: number) {
    return this.reduced ? 1 : clamp((now - this.transitionAt) / this.transitionDuration);
  }
  private change(state: Expression, now: number, restart = false, outgoing?: Pose) {
    if (this.active === state && !restart) return;
    this.previous = outgoing ?? this.capturePose(now);
    const dialogueDuration = dialogueTransitions[`${this.active}:${state}`];
    this.transitionDuration = dialogueDuration ?? defaultTransitionDuration;
    this.loopDelay = dialogueDuration ?? 0;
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
    const pose = this.addAttention(this.makePose(now), now);
    const blend = this.transitionProgress(now);
    const hop = !this.reduced && this.hopAt !== null ? sampleHop(now - this.hopAt, this.hopHeight) : null;
    // Apply the same physical trajectory to both morph endpoints. Changing an
    // expression while airborne must not interpolate Mimo back to the floor.
    return { pose: hop ? applyBodyMotion(pose, hop) : pose,
      previous: blend < 1 && this.previous ? (hop ? applyBodyMotion(this.addAttention(this.previous, now), hop) : this.addAttention(this.previous, now)) : null,
      blend, reducedMotion: this.reduced };
  }
  private makePose(now: number): Pose {
    const visualState = this.active === 'blink' && this.base !== 'blink' ? this.base : this.active;
    return sampleMimoPose(this.active, visualState, now - this.enteredAt - this.loopDelay, now, this.reduced);
  }
}
