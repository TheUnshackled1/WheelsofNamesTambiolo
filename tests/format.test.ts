import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDate, formatTime, validateParticipant } from '../src/lib/format.ts';

test('validateParticipant normalises and accepts valid input', () => {
  const r = validateParticipant('  Juan   Dela  Cruz ', ' 34 ');
  assert.equal(r.ok, true);
  assert.equal(r.fullName, 'Juan Dela Cruz');
  assert.equal(r.age, 34);
});

test('validateParticipant rejects bad input', () => {
  assert.equal(validateParticipant('', '20').ok, false);
  assert.equal(validateParticipant('A', '20').ok, false);
  assert.equal(validateParticipant('Maria Clara', '').ok, false);
  assert.equal(validateParticipant('Maria Clara', 'abc').ok, false);
  assert.equal(validateParticipant('Maria Clara', '12.5').ok, false);
  assert.equal(validateParticipant('Maria Clara', '0').ok, false);
  assert.equal(validateParticipant('Maria Clara', '121').ok, false);
  assert.equal(validateParticipant('x'.repeat(81), '30').ok, false);
});

test('formatTime / formatDate produce 12h clock output', () => {
  const iso = new Date(2026, 11, 3, 23, 5, 9).toISOString();
  assert.equal(formatTime(iso), '11:05:09 PM');
  assert.equal(formatDate(iso), 'Dec 03, 2026');
  assert.equal(formatTime(new Date(2026, 0, 1, 0, 0, 0).toISOString()), '12:00:00 AM');
});
