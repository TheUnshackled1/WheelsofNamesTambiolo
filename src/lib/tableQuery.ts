import type { Participant } from '../types.ts';

/**
 * Filters records across ALL pages (so e.g. #95 on page 5 is found from any page).
 * Strips an optional leading `#` so "#95" and "95" both match ball #95.
 */
export function filterRecords<T extends Pick<Participant, 'fullName' | 'number' | 'age' | 'category'>>(
  items: readonly T[],
  rawQuery: string,
  includeCategory = false,
): T[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [...items];
  const numQuery = q.startsWith('#') ? q.slice(1) : q;

  return items.filter(
    (item) =>
      item.fullName.toLowerCase().includes(q) ||
      (numQuery.length > 0 && String(item.number).includes(numQuery)) ||
      String(item.age).includes(q) ||
      (includeCategory && item.category.toLowerCase().includes(q)),
  );
}

/** Slices a filtered list for the requested 1-based page. */
export function paginateItems<T>(items: readonly T[], page: number, pageSize = 20) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pageItems = items.slice((safePage - 1) * pageSize, safePage * pageSize);
  return { pageItems, safePage, totalPages };
}
