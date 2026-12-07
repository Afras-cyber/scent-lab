import "server-only";

import { commerceConfig } from "@/config";
import { env } from "@/lib/env";

import {
  signDocumentToken,
  verifyDocumentToken,
  type DocumentKind,
} from "./invoice-token-core";

export type { DocumentKind } from "./invoice-token-core";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Site-relative link to the invoice or receipt PDF of `orderId`, valid for
 * `commerceConfig.documentLinkDays`. A new link every call; old ones keep
 * working until they expire. Relative so buttons work on any host; WhatsApp
 * texts make it absolute with `siteConfig.url`.
 */
export function documentUrl(orderId: string, kind: DocumentKind): string {
  const expiresAt = Date.now() + commerceConfig.documentLinkDays * DAY_MS;
  const token = signDocumentToken(
    orderId,
    kind,
    expiresAt,
    env.INVOICE_LINK_SECRET,
  );
  return `/api/invoices/${token}`;
}

export function verifyDocumentLink(token: string) {
  return verifyDocumentToken(token, env.INVOICE_LINK_SECRET);
}
