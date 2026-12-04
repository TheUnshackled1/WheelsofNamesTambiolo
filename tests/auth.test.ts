import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canAccess, verifyCredentials } from '../src/lib/auth.ts';

test('verifyCredentials validates USHER and MEDIA passcodes', () => {
  assert.equal(verifyCredentials('USHER', 'usher2026'), true);
  assert.equal(verifyCredentials('MEDIA', ' media2026 '), true);
  assert.equal(verifyCredentials('USHER', 'media2026'), false);
  assert.equal(verifyCredentials('MEDIA', 'usher2026'), false);
  assert.equal(verifyCredentials('USHER', 'wrong'), false);
  assert.equal(verifyCredentials('MEDIA', ''), false);
});

test('canAccess grants full template access to USHER and MEDIA and denies null', () => {
  for (const tpl of ['participants', 'overall', 'draw', 'winners'] as const) {
    assert.equal(canAccess('USHER', tpl), true);
    assert.equal(canAccess('MEDIA', tpl), true);
    assert.equal(canAccess(null, tpl), false);
  }
});
