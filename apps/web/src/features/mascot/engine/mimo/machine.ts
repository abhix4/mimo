import { msPerSecond } from '../motion.ts';
import { expressionNames, oneShotDurations, type Expression } from './rig.ts';
import { clamp, interpolatePoses, sampleMimoPose } from './pose.ts';

export interface MimoInputs {
  expression: Expression;
  typing: boolean;
  pending: boolean;
  speaking: boolean;
  speed: number;
}

export const defaultInputs: Readonly<MimoInputs> = {
  expression: 'idle', typing: false, pending: false, speaking: false, speed: 0,
};

// Guards run in order, once per batch of inputs. Lower-priority inputs stay
// latched so releasing a guard reveals the latest requested activity.
export const dialogueRules = [
  { input: 'pending', target: 'thinking' },
  { input: 'typing', target: 'listening' },
  { input: 'speaking', target: 'talking' },
] as const;

export function updateInputs(current: MimoInputs, patch: Partial<MimoInputs>): MimoInputs {
  const next = { ...current };
  for (const { input } of dialogueRules) {
    const value = patch[input];
    if (typeof value === 'boolean') next[input] = value;
  }
  if (patch.expression && expressionNames.includes(patch.expression)) next.expression = patch.expression;
  if (typeof patch.speed === 'number' && Number.isFinite(patch.speed)) next.speed = clamp(patch.speed, 0, 100);
  return next;
}

export function resolveActivity(inputs: MimoInputs): { input: keyof MimoInputs; state: Expression } {
  for (const { input, target } of dialogueRules) if (inputs[input]) return { input, state: target };
  if (inputs.speed > 0) return { input: 'speed', state: gaitState(inputs.speed) };
  return { input: 'expression', state: inputs.expression };
}

export function isDialogue(state: Expression) {
  return dialogueRules.some(rule => rule.target === state);
}

interface Edge {
  from: Expression | '*';
  to: Expression | '*';
  duration: number;
  holdStart?: boolean;
}

// More specific edges take precedence over the any-state fallback.
export const transitions: readonly Edge[] = [
  { from: 'listening', to: 'thinking', duration: 460, holdStart: true },
  { from: 'thinking', to: 'listening', duration: 420, holdStart: true },
  { from: 'talking', to: 'listening', duration: 400, holdStart: true },
  { from: 'talking', to: 'thinking', duration: 460, holdStart: true },
  // Begin the first syllable while the arms are still settling.
  { from: 'listening', to: 'talking', duration: 360 },
  { from: 'thinking', to: 'talking', duration: 340 },
  { from: 'wave', to: 'idle', duration: 480 },
  { from: '*', to: 'idle', duration: 400 },
  { from: '*', to: 'blink', duration: 90 },
  { from: '*', to: 'surprised', duration: 150 },
  { from: '*', to: 'jump', duration: 120 },
  { from: '*', to: 'happy', duration: 260 },
  { from: '*', to: '*', duration: 300 },
];

export function transitionFor(from: Expression, to: Expression) {
  for (const edge of transitions) {
    if ((edge.from === '*' || edge.from === from) && (edge.to === '*' || edge.to === to)) return edge;
  }
  throw new Error(`Missing transition from ${from} to ${to}`);
}

export const reactions = {
  greet: { state: 'wave', duration: 1.2 * msPerSecond.gesture, priority: 1 },
  tap: { state: 'happy', duration: 1.4 * msPerSecond.gesture, priority: 2 },
  giggle: { state: 'laughing', duration: 1.5 * msPerSecond.gesture, priority: 3 },
  celebrate: { state: 'celebrating', duration: 2.4 * msPerSecond.gesture, priority: 4 },
} as const;

// Default playback lets a single gesture finish. Explicit play durations
// stay in wall-clock milliseconds.
const clipDurations: Partial<Record<Expression, number>> = {
  ...oneShotDurations,
  wave: reactions.greet.duration,
  laughing: reactions.giggle.duration,
  celebrating: reactions.celebrate.duration,
  talking: 2.4 * msPerSecond.speech,
};
export function defaultDuration(state: Expression) {
  return clipDurations[state] ?? 2 * msPerSecond.gesture;
}

export type FaceTrigger = 'blink' | 'wink';
export type MimoTrigger = keyof typeof reactions | FaceTrigger | 'hop';

export interface MachineState {
  activity: Expression;
  reaction: Expression | null;
  face: FaceTrigger | null;
  motion: 'grounded' | 'hop' | 'queued';
  transition: { from: Expression; to: Expression; duration: number } | null;
}

function gaitState(speed: number) {
  return speed < 75 ? 'walk' : 'run';
}

// Both clips sample the same footfall, even when the speed changes mid-step.
export function cyclesPerMs(speed: number) {
  return (speed <= 50 ? .5 + speed * .015 : 1.25 + (speed - 50) / 120) / msPerSecond.gait;
}

export function sampleGait(speed: number, cycles: number, now: number, reduced: boolean) {
  const runWeight = clamp((speed - 50) / 50);
  const walk = sampleMimoPose('walk', 'walk', cycles * .8 * msPerSecond.gait, now, reduced);
  if (runWeight === 0) return walk;
  const run = sampleMimoPose('run', 'run', cycles * .6 * msPerSecond.gait, now, reduced);
  const pose = interpolatePoses(walk, run, runWeight);
  pose.state = gaitState(speed);
  return pose;
}
