import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterRecords, paginateItems } from '../src/lib/tableQuery.ts';
import type { Participant } from '../src/types.ts';

function makeParticipants(count: number): Participant[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `id-${i + 1}`,
    number: i + 1,
    fullName: `Person ${i + 1}`,
    age: 20 + (i % 30),
    category: i % 2 === 0 ? 'Member' : 'Visitor',
    addedAt: '2026-12-08T10:00:00.000Z',
  }));
}

test('paginateItems slices 20 per page and places #95 on page 5', () => {
  const all = makeParticipants(120);
  const page5 = paginateItems(all, 5, 20);
  assert.equal(page5.totalPages, 6);
  assert.equal(page5.safePage, 5);
  assert.equal(page5.pageItems.length, 20);
  assert.equal(page5.pageItems[0].number, 81);
  assert.equal(page5.pageItems[19].number, 100);
  assert.ok(page5.pageItems.some((p) => p.number === 95));
});

test('filterRecords finds #95 across all pages by name, number, or #number', () => {
  const all = makeParticipants(120);

  const byHash = filterRecords(all, '#95');
  assert.equal(byHash.length, 1);
  assert.equal(byHash[0].number, 95);

  const byName = filterRecords(all, 'person 95');
  assert.equal(byName.length, 1);
  assert.equal(byName[0].number, 95);

  const byNumber = filterRecords(all, '95');
  assert.equal(byNumber.length, 1);
  assert.equal(byNumber[0].number, 95);

  const pagedResult = paginateItems(byHash, 1, 20);
  assert.equal(pagedResult.pageItems[0].fullName, 'Person 95');
});
