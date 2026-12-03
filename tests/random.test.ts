import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomFillSync } from 'node:crypto';
import { pickRandom, secureRandomInt, type RandomFill } from '../src/lib/random.ts';

const fill: RandomFill = (buf) => randomFillSync(buf);

test('secureRandomInt stays within range', () => {
  for (const max of [1, 2, 3, 7, 10, 97, 1000]) {
    for (let i = 0; i < 2000; i++) {
      const v = secureRandomInt(max, fill);
      assert.ok(Number.isInteger(v) && v >= 0 && v < max, `value ${v} out of range for ${max}`);
    }
  }
});

test('secureRandomInt is roughly uniform', () => {
  const n = 5;
  const samples = 100_000;
  const counts = new Array(n).fill(0);
  for (let i = 0; i < samples; i++) counts[secureRandomInt(n, fill)]++;
  const expected = samples / n;
  for (const c of counts) assert.ok(Math.abs(c - expected) / expected < 0.03, `bucket ${c} deviates from ${expected}`);
});

test('secureRandomInt rejects biased values', () => {
  // Fake source: first returns a value in the biased tail, then a valid one.
  const values = [0xffffffff, 7];
  const fake: RandomFill = (buf) => {
    buf[0] = values.shift()!;
    return buf;
  };
  // 2^32 % 3 = 1, so 0xffffffff is in the rejected tail.
  assert.equal(secureRandomInt(3, fake), 7 % 3);
});

test('secureRandomInt validates input', () => {
  assert.throws(() => secureRandomInt(0, fill), RangeError);
  assert.throws(() => secureRandomInt(2.5, fill), RangeError);
});

test('pickRandom only returns pool members and rejects empty pools', () => {
  const pool = ['Ana', 'Ben', 'Carla'];
  for (let i = 0; i < 500; i++) assert.ok(pool.includes(pickRandom(pool, fill)));
  assert.throws(() => pickRandom([], fill), RangeError);
});
