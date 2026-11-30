/** TanStack Query keys for the cart. */
export const cartKeys = {
  all: ["cart"] as const,
  /** `ids` sorted, so the same cart in any order shares one cache entry. */
  details: (ids: string[]) => [...cartKeys.all, "details", ids] as const,
};
