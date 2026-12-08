// Pure, dependency-free random helpers (unit tested with Node).

/** Fills the array with random 32-bit unsigned integers. */
export type RandomFill = (buffer: Uint32Array) => Uint32Array;

const UINT32_RANGE = 0x100000000; // 2^32

/**
 * Returns an unbiased random integer in [0, maxExclusive) using rejection
 * sampling, so every index has exactly the same probability (no modulo bias).
 */
export function secureRandomInt(maxExclusive: number, fill: RandomFill): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new RangeError('maxExclusive must be a positive integer');
  }
  if (maxExclusive === 1) return 0;
  const limit = UINT32_RANGE - (UINT32_RANGE % maxExclusive);
  const buf = new Uint32Array(1);
  // Expected iterations < 2 for any maxExclusive.
  for (;;) {
    fill(buf);
    const value = buf[0];
    if (value < limit) return value % maxExclusive;
  }
}

/** Unbiased Fisher-Yates shuffle using CSPRNG rejection sampling. */
export function shufflePool<T>(pool: readonly T[], fill: RandomFill): T[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1, fill);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/** Shuffles a copy of the pool and picks one item uniformly at random. */
export function pickRandom<T>(pool: readonly T[], fill: RandomFill): T {
  if (pool.length === 0) throw new RangeError('Cannot pick from an empty pool');
  const shuffled = shufflePool(pool, fill);
  return shuffled[secureRandomInt(shuffled.length, fill)];
}
