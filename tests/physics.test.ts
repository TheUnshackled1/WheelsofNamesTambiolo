import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ballRadiusFor, defaultDrumConfig, stepDrum, syncBodies, type Body } from '../src/lib/drumPhysics.ts';
import { planStop, stopProgress, wrapAngle, TWO_PI } from '../src/lib/spinMath.ts';
import { buildBallTexture, buildPerforationTile } from '../src/lib/textures.ts';

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('balls never leave the drum while spinning', () => {
  const rand = seeded(42);
  const count = 120;
  const cfg = { ...defaultDrumConfig, ballRadius: ballRadiusFor(count) };
  const ids = Array.from({ length: count }, (_, i) => `p${i}`);
  const bodies: Body[] = syncBodies([], ids, cfg, rand);
  const maxR = cfg.radius - cfg.ballRadius + 1e-9;
  const maxX = cfg.halfLength - cfg.ballRadius + 1e-9;
  for (let step = 0; step < 1500; step++) {
    const omega = step < 1000 ? 3.4 : 0;
    stepDrum(bodies, cfg, omega, 1 / 120, step < 1000 ? 6 : 0, rand);
    for (const b of bodies) {
      assert.ok(Math.hypot(b.y, b.z) <= maxR, `ball ${b.id} escaped the wall`);
      assert.ok(Math.abs(b.x) <= maxX, `ball ${b.id} escaped an end cap`);
      assert.ok(Number.isFinite(b.vx + b.vy + b.vz));
    }
  }
});

test('balls settle at the bottom when the drum is still', () => {
  const rand = seeded(7);
  const cfg = { ...defaultDrumConfig, ballRadius: ballRadiusFor(10) };
  const bodies = syncBodies([], Array.from({ length: 10 }, (_, i) => `b${i}`), cfg, rand);
  for (let i = 0; i < 2000; i++) stepDrum(bodies, cfg, 0, 1 / 120, 0, rand);
  const avgY = bodies.reduce((s, b) => s + b.y, 0) / bodies.length;
  assert.ok(avgY < -cfg.radius * 0.4, `average height ${avgY} should be near the bottom`);
});

test('syncBodies adds and removes bodies by id', () => {
  const cfg = defaultDrumConfig;
  let bodies = syncBodies([], ['a', 'b', 'c'], cfg);
  const b = bodies.find((x) => x.id === 'b')!;
  bodies = syncBodies(bodies, ['b', 'd'], cfg);
  assert.deepEqual(bodies.map((x) => x.id).sort(), ['b', 'd']);
  assert.equal(bodies.find((x) => x.id === 'b'), b, 'existing bodies are preserved');
});

test('ballRadiusFor shrinks with more balls and stays in bounds', () => {
  assert.ok(ballRadiusFor(10) >= ballRadiusFor(100));
  assert.ok(ballRadiusFor(1000) >= 0.065);
  assert.ok(ballRadiusFor(1) <= 0.17);
});

test('planStop lands exactly on the target angle', () => {
  for (const current of [0, 1, 5.5, 100.3]) {
    for (const target of [0, Math.PI / 4, 3]) {
      const omega = 3.4;
      const { distance, duration } = planStop(current, omega, target, 1.6);
      assert.ok(duration >= 1.6 - 1e-9);
      const end = stopProgress(omega, duration, duration);
      assert.ok(Math.abs(end.angle - distance) < 1e-9);
      assert.ok(Math.abs(end.omega) < 1e-9);
      const diff = wrapAngle(current + distance - target);
      assert.ok(diff < 1e-9 || TWO_PI - diff < 1e-9, `ended at wrong angle (diff ${diff})`);
    }
  }
});

test('ball texture contains badge and digit pixels', () => {
  const w = 256;
  const h = 128;
  const tex = buildBallTexture(7, '#E8954A', '#F5EFE6', '#2B2521', w, h);
  assert.equal(tex.length, w * h * 4);
  let badge = 0;
  let digit = 0;
  for (let i = 0; i < tex.length; i += 4) {
    if (tex[i] === 0xf5 && tex[i + 1] === 0xef) badge++;
    if (tex[i] === 0x2b && tex[i + 1] === 0x25) digit++;
  }
  assert.ok(badge > 100 && digit > 20);
});

test('perforation tile has holes', () => {
  const tile = buildPerforationTile(32, 0.3);
  let holes = 0;
  for (let i = 3; i < tile.length; i += 4) if (tile[i] === 0) holes++;
  assert.ok(holes > 20 && holes < 32 * 32 * 0.5);
});
