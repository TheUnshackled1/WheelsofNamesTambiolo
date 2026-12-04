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

test('canAccess enforces USHER and MEDIA template permissions', () => {
  assert.equal(canAccess('USHER', 'participants'), true);
  assert.equal(canAccess('USHER', 'overall'), true);
  assert.equal(canAccess('USHER', 'winners'), true);
  assert.equal(canAccess('USHER', 'draw'), false);

  assert.equal(canAccess('MEDIA', 'participants'), true);
  assert.equal(canAccess('MEDIA', 'draw'), true);
  assert.equal(canAccess('MEDIA', 'winners'), true);
  assert.equal(canAccess('MEDIA', 'overall'), false);

  for (const tpl of ['participants', 'overall', 'draw', 'winners'] as const) {
    assert.equal(canAccess(null, tpl), false);
  }
});
