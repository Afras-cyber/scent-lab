import { z } from "zod";

import { commerceConfig } from "@/config";

// The order search popup: what part of an order a typed query can match.
// Shared by the route (to query) and its tests.

const LOOSE_PREFIX = new RegExp(
  `^${commerceConfig.orderCodePrefix}[\\s-]*`,
  "i",
);

export const quickSearchSchema = z.object({
  q: z.string().trim().min(1).max(100),
});

export type OrderQuery = {
  /** Part of the order number: `104` finds `AYD-10482`. */
  codeDigits?: string;
  /** Part of the local phone number, without the leading 0 or 94. */
  phoneDigits?: string;
  /** Part of the customer's name. */
  name?: string;
};

/**
 * Splits a typed query into the parts it can match. Digits match the order
 * number and (from 3 digits) the phone; `ayd 104` matches only the order
 * number; anything with letters matches the name.
 */
export function parseOrderQuery(input: string): OrderQuery {
  const q = input.trim();
  if (!q) return {};

  const afterPrefix = q.replace(LOOSE_PREFIX, "");
  if (afterPrefix !== q && /^\d{1,10}$/.test(afterPrefix)) {
    return { codeDigits: afterPrefix };
  }

  const compact = q.replace(/[\s\-().]/g, "");
  if (/^\+?\d+$/.test(compact)) {
    const digits = compact.replace(/^\+/, "");
    const local = digits.replace(/^(?:0094|94|0)/, "");
    return {
      ...(digits.length <= 10 && { codeDigits: digits }),
      ...(local.length >= 3 && { phoneDigits: local.slice(0, 9) }),
    };
  }

  return /\p{L}/u.test(q) ? { name: q } : {};
}
