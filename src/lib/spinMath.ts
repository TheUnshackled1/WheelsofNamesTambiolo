// Spin timeline math for the tambiolo (pure, unit tested).

export const TWO_PI = Math.PI * 2;

export const spinTiming = {
  accelSec: 0.7,
  cruiseSec: 3.2,
  maxOmega: 3.4, // rad/s; near the "tumbling" sweet spot for our drum size
  minDecelSec: 1.6,
} as const;

/** Positive modulo into [0, 2π). */
export function wrapAngle(a: number): number {
  return ((a % TWO_PI) + TWO_PI) % TWO_PI;
}

/**
 * Plans a constant-deceleration stop that ends exactly at an angle congruent
 * to `targetAngle` (mod 2π), taking at least `minDecelSec`.
 * Returns the total distance to travel and the duration.
 */
export function planStop(currentAngle: number, omega: number, targetAngle: number, minDecelSec: number) {
  if (omega <= 0) return { distance: 0, duration: 0 };
  const minDistance = (omega * minDecelSec) / 2;
  const base = wrapAngle(targetAngle - currentAngle);
  const extraTurns = Math.max(0, Math.ceil((minDistance - base) / TWO_PI));
  const distance = base + extraTurns * TWO_PI;
  const duration = (2 * distance) / omega; // constant deceleration from omega to 0
  return { distance, duration };
}

/** Angle travelled after `t` seconds of a constant deceleration stop. */
export function stopProgress(omega: number, duration: number, t: number): { angle: number; omega: number } {
  if (duration <= 0) return { angle: 0, omega: 0 };
  const tc = Math.min(Math.max(t, 0), duration);
  const decel = omega / duration;
  return { angle: omega * tc - 0.5 * decel * tc * tc, omega: Math.max(0, omega - decel * tc) };
}

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
