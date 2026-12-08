import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomFillSync } from 'node:crypto';
import { pickRandom, secureRandomInt, shufflePool, type RandomFill } from '../src/lib/random.ts';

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

test('shufflePool preserves all items with no duplicates or losses', () => {
  const pool = Array.from({ length: 12 }, (_, i) => i + 1);
  const shuffled = shufflePool(pool, fill);
  assert.equal(shuffled.length, 12);
  assert.deepEqual([...shuffled].sort((a, b) => a - b), pool);
});

test('pickRandom on 12 balls has no even/odd parity bias or sequential pattern', () => {
  const pool = Array.from({ length: 12 }, (_, i) => i + 1);
  let even = 0;
  let sequentialNext = 0;
  const draws = 20_000;
  let prev = 0;

  for (let i = 0; i < draws; i++) {
    const picked = pickRandom(pool, fill);
    if (picked % 2 === 0) even++;
    if (i > 0 && picked === (prev % 12) + 1) sequentialNext++;
    prev = picked;
  }

  const evenRatio = even / draws;
  const seqRatio = sequentialNext / (draws - 1);
  // Expected: 50% even, ~8.33% sequential-by-chance (1/12)
  assert.ok(Math.abs(evenRatio - 0.5) < 0.015, `parity skewed: ${evenRatio}`);
  assert.ok(Math.abs(seqRatio - 1 / 12) < 0.015, `sequential bias: ${seqRatio}`);
});
