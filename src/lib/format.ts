// Pure helpers (no React Native imports) so they can be unit tested with Node.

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

export interface ValidationResult {
  ok: boolean;
  fullName: string;
  age: number;
  errors: { fullName?: string; age?: string };
}

/** Validates and normalises participant form input. */
export function validateParticipant(rawName: string, rawAge: string): ValidationResult {
  const fullName = rawName.trim().replace(/\s+/g, ' ');
  const errors: ValidationResult['errors'] = {};
  if (fullName.length < 2) errors.fullName = 'Please enter the full name.';
  else if (fullName.length > 80) errors.fullName = 'Name is too long (max 80 characters).';

  const ageText = rawAge.trim();
  const age = Number(ageText);
  if (!ageText) errors.age = 'Age is required.';
  else if (!/^\d+$/.test(ageText) || !Number.isInteger(age)) errors.age = 'Age must be a whole number.';
  else if (age < 1 || age > 120) errors.age = 'Age must be between 1 and 120.';

  return { ok: !errors.fullName && !errors.age, fullName, age, errors };
}
