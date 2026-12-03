// Lightweight ball-in-rotating-drum simulation.
// Pure TypeScript (no three.js / RN imports) so it runs identically on web,
// iOS and Android, and can be unit tested with Node.
//
// Coordinate frame (world): the drum axis is the X axis. The circular
// cross-section lives in the Y/Z plane; gravity pulls toward -Y.

export interface Body {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Visual spin accumulators. */
  rx: number;
  rz: number;
}

export interface DrumConfig {
  /** Inner radius of the drum. */
  radius: number;
  /** Half of the drum's inner length (along X). */
  halfLength: number;
  ballRadius: number;
  gravity: number;
  /** Bounciness, 0..1. */
  restitution: number;
  /** How strongly the turning wall drags balls along (0..1 per contact). */
  wallFriction: number;
}

export const defaultDrumConfig: DrumConfig = {
  radius: 1.12,
  halfLength: 1.22,
  ballRadius: 0.16,
  gravity: 12,
  restitution: 0.45,
  wallFriction: 0.35,
};

/** Shrinks balls as the crowd grows so everyone fits in the drum. */
export function ballRadiusFor(count: number): number {
  if (count <= 0) return 0.17;
  const r = 0.17 * Math.cbrt(30 / Math.max(count, 1));
  return Math.min(0.17, Math.max(0.065, r));
}

export function createBody(id: string, cfg: DrumConfig, rand: () => number = Math.random): Body {
  const maxR = cfg.radius - cfg.ballRadius;
  // Start somewhere in the lower half of the drum.
  const angle = Math.PI + (rand() - 0.5) * Math.PI * 0.9; // around -Y
  const dist = maxR * (0.35 + rand() * 0.6);
  return {
    id,
    x: (rand() * 2 - 1) * (cfg.halfLength - cfg.ballRadius),
    y: Math.cos(angle) * dist,
    z: Math.sin(angle) * dist,
    vx: 0,
    vy: 0,
    vz: 0,
    rx: rand() * Math.PI * 2,
    rz: rand() * Math.PI * 2,
  };
}

/**
 * Advances the simulation.
 * @param omega angular velocity of the drum wall in the Y/Z plane (rad/s),
 *              positive = direction of increasing atan2(y, z).
 * @param agitation random kick strength (0 = none) for extra tumbling.
 */
export function stepDrum(
  bodies: Body[],
  cfg: DrumConfig,
  omega: number,
  dt: number,
  agitation = 0,
  rand: () => number = Math.random,
): void {
  const r = cfg.ballRadius;
  const maxR = cfg.radius - r;
  const maxX = cfg.halfLength - r;
  const e = cfg.restitution;
  const damping = Math.pow(0.985, dt * 60);

  for (const b of bodies) {
    b.vy -= cfg.gravity * dt;
    if (agitation > 0) {
      b.vx += (rand() - 0.5) * agitation * dt;
      b.vy += (rand() - 0.5) * agitation * dt;
      b.vz += (rand() - 0.5) * agitation * dt;
    }
    b.vx *= damping;
    b.vy *= damping;
    b.vz *= damping;

    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;

    // End caps
    if (b.x > maxX) {
      b.x = maxX;
      if (b.vx > 0) b.vx = -b.vx * e;
    } else if (b.x < -maxX) {
      b.x = -maxX;
      if (b.vx < 0) b.vx = -b.vx * e;
    }

    // Cylindrical wall
    const d = Math.hypot(b.y, b.z);
    if (d > maxR) {
      const ny = b.y / d;
      const nz = b.z / d;
      b.y = ny * maxR;
      b.z = nz * maxR;
      const vn = b.vy * ny + b.vz * nz;
      if (vn > 0) {
        b.vy -= (1 + e) * vn * ny;
        b.vz -= (1 + e) * vn * nz;
      }
      // Tangent in the direction of increasing angle: (nz, -ny).
      const ty = nz;
      const tz = -ny;
      const vt = b.vy * ty + b.vz * tz;
      const wallSpeed = omega * maxR;
      const dv = (wallSpeed - vt) * cfg.wallFriction;
      b.vy += dv * ty;
      b.vz += dv * tz;
    }
  }

  // Ball-ball collisions (O(n^2), fine for a few hundred balls)
  const minDist = r * 2;
  const minDist2 = minDist * minDist;
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const dist2 = dx * dx + dy * dy + dz * dz;
      if (dist2 >= minDist2 || dist2 === 0) continue;
      const dist = Math.sqrt(dist2);
      const nx = dx / dist;
      const ny = dy / dist;
      const nz = dz / dist;
      const overlap = (minDist - dist) * 0.5;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      a.z -= nz * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;
      b.z += nz * overlap;
      const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz;
      if (rv < 0) {
        const impulse = (-(1 + e) * rv) / 2;
        a.vx -= impulse * nx;
        a.vy -= impulse * ny;
        a.vz -= impulse * nz;
        b.vx += impulse * nx;
        b.vy += impulse * ny;
        b.vz += impulse * nz;
      }
    }
  }

  // Re-clamp after collision separation so nothing escapes the drum.
  for (const b of bodies) {
    const d = Math.hypot(b.y, b.z);
    if (d > maxR) {
      b.y = (b.y / d) * maxR;
      b.z = (b.z / d) * maxR;
    }
    if (b.x > maxX) b.x = maxX;
    else if (b.x < -maxX) b.x = -maxX;
    // Rolling look
    b.rx += (b.vz * dt) / r;
    b.rz -= (b.vx * dt) / r;
  }
}

/** Keeps the body list in sync with the participant ids (adds/removes). */
export function syncBodies(bodies: Body[], ids: readonly string[], cfg: DrumConfig, rand: () => number = Math.random): Body[] {
  const wanted = new Set(ids);
  const kept = bodies.filter((b) => wanted.has(b.id));
  const have = new Set(kept.map((b) => b.id));
  for (const id of ids) if (!have.has(id)) kept.push(createBody(id, cfg, rand));
  return kept;
}
