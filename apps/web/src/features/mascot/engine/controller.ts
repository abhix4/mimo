import { sampleHop, hopDuration } from './motion.ts';
import { applyIdleGesture, gestureLengths, type Gesture, type IdleGesture } from './mimo/idle.ts';
import { applyBodyMotion, blinkOpenness, clamp, interpolatePoses, sampleMimoPose, winkAmount } from './mimo/pose.ts';
import { expressionNames, oneShotDurations, type Expression, type Pose } from './mimo/rig.ts';
import {
  cyclesPerMs, defaultDuration, defaultInputs, isDialogue, reactions, resolveActivity, sampleGait, transitionFor, updateInputs,
  type FaceTrigger, type MachineState, type MimoInputs, type MimoTrigger,
} from './mimo/machine.ts';

export { expressionNames, oneShotDurations } from './mimo/rig.ts';
export type { Expression, Pose } from './mimo/rig.ts';
export type { MimoInputs, MimoTrigger, MachineState } from './mimo/machine.ts';
export { interpolatePoses } from './mimo/pose.ts';

export interface Snapshot {
  pose: Pose;
  previous: Pose | null;
  blend: number;
  reducedMotion: boolean;
  machine: MachineState;
}

/** Keep the activity identities used for joint timing and emotes, even when
 * the accessibility callback is reporting a blink or wink. */
export function resolveFrame({ pose, previous, blend, machine }: Snapshot): Pose {
  const target = machine.face ? { ...pose, state: machine.reaction ?? machine.activity } : pose;
  return previous ? interpolatePoses(previous, target, blend) : target;
}

interface Clip { state: Expression; start: number }
type PoseSampler = (state: Expression, elapsed: number, now: number, reduced: boolean) => Pose;
const mimoPose: PoseSampler = (state, elapsed, now, reduced) => sampleMimoPose(state, state, elapsed, now, reduced);
interface Reaction extends Clip { until: number; priority: number }
interface Face { state: FaceTrigger; start: number; until: number; automatic: boolean }
interface Mix { previous: Pose; start: number; edge: NonNullable<MachineState['transition']> }
const centered = { fromX: 0, fromY: 0, x: 0, y: 0, at: 0, until: 0 };
const gestures = Object.keys(gestureLengths) as Gesture[];

export class MascotController {
  private inputs = defaultInputs;
  private activity: Clip & { input: keyof MimoInputs };
  private reaction: Reaction | null = null;
  private face: Face | null = null;
  private mix: Mix | null = null;
  private gait = { cycles: 0, at: 0 };
  private taps: number[] = [];
  private hopAt: number | null = null;
  private queuedHop = false;
  private hopCount = 0;
  private hopHeight = 26;
  private attention = centered;
  private reduced = false;
  private random: () => number;
  private samplePose: PoseSampler;
  private nextBlink = 0;
  private nextIdle = 0;
  private gesture: IdleGesture | null = null;
  private lastGesture: Gesture | null = null;

  constructor({ now = 0, random = Math.random, samplePose = mimoPose }: {
    now?: number; random?: () => number; samplePose?: PoseSampler;
  } = {}) {
    this.activity = { ...resolveActivity(defaultInputs), start: now };
    this.random = random;
    this.samplePose = samplePose;
    this.scheduleIdle(now);
  }

  private between(min: number, max: number) { return min + this.random() * (max - min); }
  private scheduleIdle(now: number) {
    this.gesture = null;
    this.nextBlink = now + this.between(3000, 6000);
    this.nextIdle = now + this.between(9000, 14000);
  }

  private interruptIdle(now: number) {
    if (this.gesture) this.gesture.releaseAt ??= now;
    this.nextIdle = Math.max(this.nextIdle, now + 6000);
  }

  setState(expression: Expression, now: number) { this.setInputs({ expression }, now); }

  setInputs(patch: Partial<MimoInputs>, now: number) {
    this.advance(now);
    const next = updateInputs(this.inputs, patch);
    const target = resolveActivity(next);
    const moving = this.activity.input === 'speed';
    const willMove = target.input === 'speed';
    if (moving === willMove && (moving || target.state === this.activity.state)) {
      if (moving && next.speed !== this.inputs.speed) {
        this.gait = { cycles: this.cyclesAt(now), at: now };
        if (this.mix && !this.reaction && target.state !== this.activity.state) {
          this.mix.edge = { ...this.mix.edge, to: target.state };
        }
      }
      this.inputs = next;
      this.activity = { ...target, start: this.activity.start };
      return;
    }

    const outgoing = this.capturePose(now);
    this.inputs = next;
    if (willMove) this.gait = { cycles: 0, at: now };
    this.reaction = null;
    this.taps = [];
    this.scheduleIdle(now);
    const delay = this.transition(outgoing, target.state, now);
    this.activity = { ...target, start: now + delay };
  }

  setReducedMotion(reduced: boolean, now: number) {
    this.advance(now);
    this.reduced = reduced;
    if (reduced) {
      this.hopAt = null;
      this.queuedHop = false;
      this.mix = null;
      this.attention = centered;
      if (this.face?.automatic) this.face = null;
    }
    this.scheduleIdle(now);
  }

  play(state: Expression, now: number, duration = defaultDuration(state)) {
    if (!expressionNames.includes(state) || !Number.isFinite(duration) || duration <= 0) return;
    this.advance(now);
    if (state === 'blink' || state === 'wink') {
      this.interruptIdle(now);
      this.face = { state, start: now, until: now + duration, automatic: false };
    } else this.react(state, now, duration, 5);
  }

  tap(now: number) { this.fire('tap', now); }
  celebrate(now: number) { this.fire('celebrate', now); }

  fire(trigger: MimoTrigger, now: number) {
    if (trigger === 'blink' || trigger === 'wink') {
      this.play(trigger, now);
      return;
    }
    this.advance(now);
    if (trigger === 'hop') {
      this.requestHop(now);
      return;
    }
    if (trigger === 'tap') {
      if (this.reaction?.state === 'laughing') {
        this.reaction.until = now + reactions.giggle.duration;
        return;
      }
      this.requestHop(now);
      if (isDialogue(this.activity.state)) return;
      this.taps = this.taps.filter(time => now - time < 1100);
      this.taps.push(now);
      if (this.taps.length >= 3) trigger = 'giggle';
      else if (this.queuedHop && this.hopAt !== null && this.reaction?.priority === reactions.tap.priority) {
        // Finish the cheek squeeze once and keep the grin through both landings.
        this.reaction.until = this.hopAt + 2 * hopDuration;
        return;
      }
    }
    if (trigger === 'greet' && this.activity.state !== 'idle') return;
    const rule = reactions[trigger];
    if (!rule || rule.priority < (this.reaction?.priority ?? 0)) return;
    if (trigger === 'giggle') { this.queuedHop = false; this.taps = []; }
    this.react(rule.state, now, rule.duration, rule.priority);
  }

  reset(now: number) {
    this.inputs = defaultInputs;
    this.activity = { ...resolveActivity(defaultInputs), start: now };
    this.mix = this.reaction = this.face = null;
    this.taps = [];
    this.hopAt = null;
    this.queuedHop = false;
    this.hopCount = 0;
    this.attention = centered;
    this.lastGesture = null;
    this.scheduleIdle(now);
  }

  get nextChangeAt(): number | null {
    const deadline = Math.min(this.reaction?.until ?? Infinity, this.face?.until ?? Infinity);
    return deadline === Infinity ? null : deadline;
  }
  lookAt(x: number, y: number, now: number) {
    if (this.reduced || !Number.isFinite(x) || !Number.isFinite(y)) return;
    x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y));
    if (Math.hypot(x - this.attention.x, y - this.attention.y) < 0.025) return;
    this.interruptIdle(now);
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
    const approach = ease((now - this.attention.at) / 230);
    const release = 1 - ease((now - this.attention.until) / 480);
    return { x: (this.attention.fromX + (this.attention.x - this.attention.fromX) * approach) * release,
      y: (this.attention.fromY + (this.attention.y - this.attention.fromY) * approach) * release };
  }
  private addAttention(pose: Pose, now: number): Pose {
    const state = pose.state === 'blink' ? this.activity.state : pose.state;
    if (this.reduced || !['idle', 'listening', 'curious'].includes(state)) return pose;
    const attention = this.attentionAt(now);
    return { ...pose, gazeX: pose.gazeX + attention.x * 1.8, gazeY: pose.gazeY + attention.y * 1.1,
      headX: pose.headX + attention.x * 1.6, faceX: pose.faceX + attention.x * 1.5, faceY: pose.faceY + attention.y * 0.65,
      headTilt: pose.headTilt + attention.x * 0.025 };
  }

  private requestHop(now: number) {
    if (this.reduced) return;
    if (this.hopAt === null) this.startHop(now);
    else this.queuedHop = true;
  }
  private startHop(now: number) {
    this.interruptIdle(now);
    this.hopAt = now; this.hopHeight = [24, 22, 25][this.hopCount++ % 3];
  }

  private react(state: Expression, now: number, duration: number, priority: number) {
    const previous = this.capturePose(now);
    this.gesture = null;
    const delay = this.transition(previous, state, now);
    this.reaction = { state, start: now + delay, until: now + duration, priority };
    if (this.face?.automatic) this.face = null;
  }

  private transition(previous: Pose, to: Expression, now: number) {
    const { duration, holdStart } = transitionFor(previous.state, to);
    this.mix = this.reduced ? null : { previous, start: now, edge: { from: previous.state, to, duration } };
    return holdStart && !this.reduced ? duration : 0;
  }

  // Resolve exits at their scheduled time, even after a suspended frame.
  private advance(now: number) {
    if (this.face && now >= this.face.until) this.face = null;
    if (this.reaction && now >= this.reaction.until) {
      const exit = this.reaction.until;
      const previous = this.capturePose(exit);
      this.reaction = null;
      this.transition(previous, this.activity.state, exit);
      if (this.activity.state === 'idle') this.scheduleIdle(exit);
    }
    if (this.mix && now >= this.mix.start + this.mix.edge.duration) this.mix = null;
    if (this.hopAt !== null && now >= this.hopAt + hopDuration) {
      const next = this.hopAt + hopDuration;
      this.hopAt = null;
      if (this.queuedHop && now < next + hopDuration) this.startHop(next);
      this.queuedHop = false;
    }
  }

  private idle(now: number) {
    if (this.reduced || this.reaction || this.face || this.mix || this.hopAt !== null) return;
    const state = this.activity.state;
    if (this.gesture) {
      if (now < this.gesture.start + gestureLengths[this.gesture.kind]) return;
      this.gesture = null;
    }
    // Discard missed cues after a hidden tab or a long gap between frames.
    if (state === 'idle' && now > this.nextIdle + 2000) {
      this.scheduleIdle(now);
      return;
    }
    if (now >= this.nextBlink && ['idle', 'curious', 'listening', 'concerned'].includes(state)) {
      this.face = { state: 'blink', start: now, until: now + oneShotDurations.blink, automatic: true };
      this.nextBlink = now + this.between(3300, 6200);
      this.nextIdle = Math.max(this.nextIdle, now + 1300);
    } else if (state === 'idle' && now >= this.nextIdle) {
      const choices = gestures.filter(kind => kind !== this.lastGesture);
      const kind = choices[Math.min(choices.length - 1, Math.floor(this.random() * choices.length))];
      this.gesture = { kind, start: now, side: this.random() < .5 ? -1 : 1 };
      this.lastGesture = kind;
      const end = now + gestureLengths[kind];
      // The smile already closes the eyes. Give it room before the next blink.
      this.nextBlink = Math.max(this.nextBlink, end + (kind === 'settle' ? 2600 : 900));
      const quiet = now - this.activity.start > 60000;
      this.nextIdle = end + (quiet ? this.between(24000, 38000) : this.between(14000, 24000));
    }
  }

  private cyclesAt(now: number) {
    return this.gait.cycles + (now - this.gait.at) * cyclesPerMs(this.inputs.speed);
  }

  private currentPose(now: number) {
    const { state, start } = this.reaction ?? this.activity;
    if (!this.reaction && this.activity.input === 'speed') {
      return sampleGait(this.inputs.speed, this.cyclesAt(now), now, this.reduced);
    }
    const pose = this.samplePose(state, now - start, now, this.reduced);
    if (state === 'idle' && this.gesture) applyIdleGesture(pose, this.gesture, now);
    return this.addAttention(pose, now);
  }

  private progress(now: number) {
    return this.mix ? clamp((now - this.mix.start) / this.mix.edge.duration) : 1;
  }

  private capturePose(now: number): Pose {
    const pose = this.currentPose(now);
    return this.mix ? interpolatePoses(this.mix.previous, pose, this.progress(now)) : pose;
  }

  sample(now: number): Snapshot {
    this.advance(now);
    this.idle(now);
    const hop = this.hopAt === null ? null : sampleHop(now - this.hopAt, this.hopHeight);
    // Apply independent layers to both endpoints. Interruption captures only
    // the expression mix, so a hop or wink cannot get applied twice.
    const compose = (source: Pose, destination: boolean) => {
      let pose = source;
      if (this.face) {
        const { state, start, until } = this.face;
        const age = (now - start) / (until - start) * oneShotDurations[state];
        // A natural blink closes the eyelids without changing the expression
        // reported to React or the mascot's accessible name.
        pose = { ...source, state: destination && !this.face.automatic ? state : source.state };
        if (state === 'blink') pose.eyeOpen *= this.reduced ? 0 : blinkOpenness(age);
        else {
          pose.wink = this.reduced ? 1 : winkAmount(age);
          pose.eyeSmile *= 1 - pose.wink;
        }
      }
      return hop ? applyBodyMotion(pose, hop) : pose;
    };
    return {
      pose: compose(this.currentPose(now), true),
      previous: this.mix ? compose(this.mix.previous, false) : null,
      blend: this.progress(now), reducedMotion: this.reduced,
      machine: {
        activity: this.activity.state, reaction: this.reaction?.state ?? null,
        face: this.face?.state ?? null, motion: this.queuedHop ? 'queued' : hop ? 'hop' : 'grounded',
        transition: this.mix?.edge ?? null,
      },
    };
  }
}
