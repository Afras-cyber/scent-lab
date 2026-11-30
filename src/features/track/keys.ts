/** TanStack Query keys for Track Order. The cache is in memory only. */
export const trackKeys = {
  all: ["track"] as const,
  order: (code: string, phone: string) =>
    [...trackKeys.all, "order", code, phone] as const,
};
