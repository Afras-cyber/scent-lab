// The packing slip is pasted on the parcel, so it must fit one sheet. These
// rules decide how much goes on it per paper size; the full item list prints
// on its own (`?view=list`).

// A6 shows no item rows, only the count: every item goes on the full list.
export const SLIP_SIZES = {
  a6: { label: "A6", width: 105, height: 148, margin: 6, maxRows: 0 },
  a5: { label: "A5", width: 148, height: 210, margin: 8, maxRows: 5 },
} as const;

export type SlipSize = keyof typeof SLIP_SIZES;

/** `?size=` → a paper size; anything else is the default, A5. */
export function parseSlipSize(param: unknown): SlipSize {
  return param === "a6" ? "a6" : "a5";
}

/**
 * The item rows that fit. When there are more lines than `maxRows`, the last
 * row becomes "+ N more", so the table never has more than `maxRows` rows.
 */
export function slipItems<T extends { quantity: number }>(
  items: readonly T[],
  maxRows: number,
): {
  shown: T[];
  more: { lines: number; pieces: number } | null;
  totals: { lines: number; pieces: number };
} {
  const pieces = (list: readonly T[]) =>
    list.reduce((sum, i) => sum + i.quantity, 0);
  const totals = { lines: items.length, pieces: pieces(items) };
  if (items.length <= maxRows) return { shown: [...items], more: null, totals };
  const shown = items.slice(0, Math.max(0, maxRows - 1));
  const rest = items.slice(shown.length);
  return {
    shown,
    more: { lines: rest.length, pieces: pieces(rest) },
    totals,
  };
}

/**
 * How many text sizes to step down for a long value: 0 up to the first limit,
 * 1 up to the second, then 2. Long names and addresses shrink, never get cut.
 */
export function textStep(text: string, limits: readonly [number, number]) {
  const length = text.trim().length;
  return length > limits[1] ? 2 : length > limits[0] ? 1 : 0;
}
