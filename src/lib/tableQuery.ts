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

export interface SimilarCandidate {
  id: string;
  fullName: string;
  age: number;
  category: Participant['category'];
  isWinner?: boolean;
}

/** Extracts significant lowercase word tokens (length >= 3, ignoring initials like "P."). */
function nameTokens(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);
}

/**
 * Finds already-registered participants (or winners) with an identical or
 * overlapping name (e.g. "Francene" or "Francene Perez" vs "Francene Adaro").
 */
export function findSimilarParticipants<T extends SimilarCandidate>(
  candidateName: string,
  existing: readonly T[],
  excludeId?: string | null,
): T[] {
  const norm = candidateName.trim().replace(/\s+/g, ' ').toLowerCase();
  if (!norm) return [];
  const tokens = nameTokens(norm);

  return existing.filter((item) => {
    if (excludeId && item.id === excludeId) return false;
    const itemNorm = item.fullName.trim().replace(/\s+/g, ' ').toLowerCase();
    if (itemNorm === norm) return true;
    if (tokens.length === 0) return false;
    const itemTokens = nameTokens(itemNorm);
    return tokens.some((t) => itemTokens.includes(t));
  });
}
