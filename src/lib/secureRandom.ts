import * as Crypto from 'expo-crypto';
import { pickRandom, type RandomFill } from './random';

/** Cryptographically secure random source backed by expo-crypto. */
export const cryptoFill: RandomFill = (buffer) => Crypto.getRandomValues(buffer);

export function pickWinner<T>(pool: readonly T[]): T {
  return pickRandom(pool, cryptoFill);
}

export function newId(): string {
  return Crypto.randomUUID();
}
