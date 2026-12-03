import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDate, formatTime, toTitleCase, validateParticipant } from '../src/lib/format.ts';

test('toTitleCase capitalizes every word first letter', () => {
  assert.equal(toTitleCase('juan dela cruz'), 'Juan Dela Cruz');
  assert.equal(toTitleCase('  maria   clara '), '  Maria   Clara ');
});

test('validateParticipant normalises and accepts valid input (13-99)', () => {
  const r = validateParticipant('  juan   dela  cruz ', ' 34 ', 'Member');
  assert.equal(r.ok, true);
  assert.equal(r.underAge, false);
  assert.equal(r.fullName, 'Juan Dela Cruz');
  assert.equal(r.age, 34);
  assert.equal(r.category, 'Member');
  assert.equal(validateParticipant('Ana Reyes', '13', 'Visitor').ok, true);
  assert.equal(validateParticipant('Ana Reyes', '99', 'Member').ok, true);
});

test('validateParticipant requires Member or Visitor category', () => {
  const r = validateParticipant('Juan Dela Cruz', '25', null);
  assert.equal(r.ok, false);
  assert.equal(r.errors.category, 'Please select Member or Visitor.');
});

test('validateParticipant flags ages 12 and below as underAge', () => {
  const r12 = validateParticipant('Maria Clara', '12');
  assert.equal(r12.ok, false);
  assert.equal(r12.underAge, true);
  const r0 = validateParticipant('Maria Clara', '0');
  assert.equal(r0.ok, false);
  assert.equal(r0.underAge, true);
});

test('validateParticipant rejects bad input and 3-digit ages', () => {
  assert.equal(validateParticipant('', '20').ok, false);
  assert.equal(validateParticipant('A', '20').ok, false);
  assert.equal(validateParticipant('Maria Clara', '').ok, false);
  assert.equal(validateParticipant('Maria Clara', 'abc').ok, false);
  assert.equal(validateParticipant('Maria Clara', '12.5').ok, false);
  assert.equal(validateParticipant('Maria Clara', '100').ok, false);
  assert.equal(validateParticipant('x'.repeat(81), '30').ok, false);
});

test('formatTime / formatDate produce 12h clock output', () => {
  const iso = new Date(2026, 11, 3, 23, 5, 9).toISOString();
  assert.equal(formatTime(iso), '11:05:09 PM');
  assert.equal(formatDate(iso), 'Dec 03, 2026');
  assert.equal(formatTime(new Date(2026, 0, 1, 0, 0, 0).toISOString()), '12:00:00 AM');
});
