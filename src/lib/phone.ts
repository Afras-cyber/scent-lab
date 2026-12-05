/**
 * Normalizes a Sri Lankan phone number to E.164 (`+94` + 9 digits).
 * Accepts `077 123 4567`, `0771234567`, `771234567`, `94771234567` and
 * `+94 77 123 4567`. Returns null for anything else.
 */
export function normalizeLkPhone(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, "");
  const match = /^(?:\+94|0094|94|0)?([1-9]\d{8})$/.exec(digits);
  return match ? `+94${match[1]}` : null;
}

/** `+94771234567` → `+94 77 *** 4567`, for documents a link can reach. */
export function maskLkPhone(e164: string): string {
  const match = /^\+94(\d{2})\d{3}(\d{4})$/.exec(e164);
  return match ? `+94 ${match[1]} *** ${match[2]}` : "";
}

/** `+94771234567` → `077 123 4567`, as staff read and dial it. */
export function formatLkPhone(e164: string): string {
  const match = /^\+94(\d{2})(\d{3})(\d{4})$/.exec(e164);
  return match ? `0${match[1]} ${match[2]} ${match[3]}` : e164;
}
