// Search helpers for the browser. Kept out of schemas.ts (which imports Zod)
// so the header's search popup doesn't add Zod to every page.

/** Popup queries start at this many characters. */
export const MIN_QUERY_LENGTH = 2;

/** `/search` URL for a query, optionally limited to one collection. */
export function searchHref(q: string, collection?: string): string {
  const params = new URLSearchParams({ q: q.trim() });
  if (collection) params.set("collection", collection);
  return `/search?${params}`;
}
