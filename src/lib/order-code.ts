import { commerceConfig } from "@/config";

const prefix = commerceConfig.orderCodePrefix;

/** A well-formed order code, e.g. `AYD-10482`. */
export const ORDER_CODE_PATTERN = new RegExp(`^${prefix}-\\d{1,10}$`);

const LOOSE_PREFIX = new RegExp(`^${prefix}[\\s-]*`);

/**
 * Normalizes what customers type: `ayd 10482`, `AYD10482` and `10482` all
 * become `AYD-10482`. Returns null for anything else.
 */
export function normalizeOrderCode(input: string): string | null {
  const digits = input.trim().toUpperCase().replace(LOOSE_PREFIX, "");
  return /^\d{1,10}$/.test(digits) ? `${prefix}-${digits}` : null;
}

/** `AYD-10482` → `10482`, the number shared by its invoice and receipt. */
export function orderNumber(code: string): string {
  return code.slice(prefix.length + 1);
}
