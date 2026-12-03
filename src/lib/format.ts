// Pure helpers (no React Native imports) so they can be unit tested with Node.
import type { ParticipantCategory } from '../types.ts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

/** "11:05:23 PM" */
export function formatTime(iso: string): string {
  const d = new Date(iso);
  const h24 = d.getHours();
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${h24 < 12 ? 'AM' : 'PM'}`;
}

/** "Dec 03, 2026" */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${MONTHS[d.getMonth()]} ${pad(d.getDate())}, ${d.getFullYear()}`;
}

/** "Dec 03, 2026 · 11:05:23 PM" */
export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} · ${formatTime(iso)}`;
}

/** Capitalizes the first character of every word while preserving spaces. */
export function toTitleCase(input: string): string {
  return input.replace(/(^|\s+)(\S)/g, (_, space: string, ch: string) => `${space}${ch.toUpperCase()}`);
}

export interface ValidationResult {
  ok: boolean;
  fullName: string;
  age: number;
  category: ParticipantCategory | null;
  underAge: boolean;
  errors: { fullName?: string; age?: string; category?: string };
}

/** Validates and normalises participant form input. */
export function validateParticipant(
  rawName: string,
  rawAge: string,
  category: ParticipantCategory | null = 'Member',
): ValidationResult {
  const fullName = toTitleCase(rawName.trim().replace(/\s+/g, ' '));
  const errors: ValidationResult['errors'] = {};
  if (fullName.length < 2) errors.fullName = 'Please enter the full name.';
  else if (fullName.length > 80) errors.fullName = 'Name is too long (max 80 characters).';

  const ageText = rawAge.trim();
  const age = Number(ageText);
  let underAge = false;
  if (!ageText) {
    errors.age = 'Age is required.';
  } else if (!/^\d{1,2}$/.test(ageText) || !Number.isInteger(age)) {
    errors.age = 'Age must be a 2-digit whole number.';
  } else if (age <= 12) {
    underAge = true;
    errors.age = 'Ages 12 and below are not accepted.';
  } else if (age > 99) {
    errors.age = 'Age must be between 13 and 99.';
  }

  if (category !== 'Member' && category !== 'Visitor') {
    errors.category = 'Please select Member or Visitor.';
  }

  return {
    ok: !errors.fullName && !errors.age && !errors.category,
    fullName,
    age,
    category,
    underAge,
    errors,
  };
}
