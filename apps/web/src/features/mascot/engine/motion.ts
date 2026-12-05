/** Clock-based motion curves: deterministic, frame-rate independent, no physics library. */
export const hopTiming = { anticipation: 110, flight: 500, settle: 480 } as const;
export const hopDuration = hopTiming.anticipation + hopTiming.flight + hopTiming.settle;
export interface BodyMotion {
  lift: number; tuck: number; squash: number; headLag: number; earLag: number; armSwing: number;
  shadowScale: number; shadowOpacity: number; active: boolean;
}
export const restMotion: BodyMotion = { lift: 0, tuck: 0, squash: 0, headLag: 0, earLag: 0, armSwing: 0, shadowScale: 1, shadowOpacity: 0.1, active: false };
const smooth = (value: number) => value * value * (3 - 2 * value);
const ramp = (value: number) => smooth(Math.max(0, Math.min(1, value)));
export function dampedSpring(seconds: number, frequency = 14, damping = 8) {
  return seconds <= 0 ? 0 : Math.exp(-damping * seconds) * Math.sin(frequency * seconds);
}
export function sampleHop(age: number, height = 26): BodyMotion {
  if (age < 0 || age >= hopDuration) return { ...restMotion };
  if (age < hopTiming.anticipation) {
    const crouch = smooth(age / hopTiming.anticipation);
    return { ...restMotion, active: true, squash: -0.06 * crouch, headLag: crouch * 1.1, earLag: crouch * 0.035, armSwing: -crouch * 0.04 };
  }
  const flightAge = age - hopTiming.anticipation;
  if (flightAge < hopTiming.flight) {
    const t = flightAge / hopTiming.flight;
    // Ease out of the crouch and into the landing compression.
    const altitude = (4 * t * (1 - t)) ** 1.25;
    const release = Math.min(1, t / 0.16);
    const releaseEase = smooth(release);
    const stretch = -0.06 * (1 - releaseEase) + Math.sin(Math.PI * t) * 0.035 * releaseEase;
    return { active: true, lift: -height * altitude, tuck: ramp((t - 0.15) / 0.35) * (1 - ramp((t - 0.61) / 0.39)),
      squash: stretch,
      headLag: 1.1 * (1 - releaseEase) + Math.sin(Math.PI * 2 * t) * 1.7 * releaseEase,
      earLag: 0.035 * (1 - releaseEase) + Math.sin(Math.PI * 2 * t) * 0.075 * releaseEase,
      armSwing: -0.04 * (1 - releaseEase) + Math.sin(Math.PI * t) * 0.14 * releaseEase,
      shadowScale: 1 - altitude * 0.28, shadowOpacity: 0.1 - altitude * 0.045 };
  }
  const seconds = (flightAge - hopTiming.flight) / 1000;
  const spring = dampedSpring(seconds, 14, 8);
  const tail = seconds < 0.38 ? 1 : smooth(Math.max(0, (0.48 - seconds) / 0.1));
  const lateSpring = dampedSpring(Math.max(0, seconds - 0.035), 16, 6) * tail;
  // Settle at the floor. Impact deforms the body rather than sinking its feet.
  return { ...restMotion, active: true, squash: -spring * 0.1,
    headLag: spring * 2.1, earLag: lateSpring * 0.12, armSwing: lateSpring * 0.07 };
}
export function celebrationMotion(seconds: number): BodyMotion {
  const cycle = Math.max(0, Math.floor(seconds / 0.8));
  const t = Math.max(0, seconds % 0.8);
  const height = Math.max(3, 8 - cycle * 1.5);
  // Small consecutive bounds, each with a brief landing before the next one.
  if (t < 0.1) return { ...restMotion, active: true, squash: -smooth(t / 0.1) * 0.035 };
  if (t < 0.55) {
    const p = (t - 0.1) / 0.45, altitude = 4 * p * (1 - p);
    const release = smooth(Math.min(1, p / 0.18));
    return { active: true, lift: -height * altitude, tuck: 0.55 * Math.sin(Math.PI * p) ** 2, squash: -0.035 * (1 - release) + Math.sin(Math.PI * p) * 0.02 * release,
      headLag: Math.sin(Math.PI * 2 * p), earLag: Math.sin(Math.PI * 2 * p) * 0.07,
      armSwing: 0, shadowScale: 1 - altitude * 0.1, shadowOpacity: 0.1 - altitude * 0.02 };
  }
  const spring = dampedSpring(t - 0.55, 16, 12);
  return { ...restMotion, active: true, squash: -spring * 0.055, headLag: spring, earLag: spring * 0.07 };
}
