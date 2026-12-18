import {
  checkoutConfig,
  commerceConfig,
  siteConfig,
  whatsappConfig,
  type PaymentMethod,
} from "@/config";
import type { DocumentKind } from "@/lib/invoice-token";
import { formatDate, formatLKR } from "@/lib/format";
import { orderNumber } from "@/lib/order-code";

import { fillMessage } from "./link";

export type DocumentMessageInput = {
  /** First name, for the greeting. */
  name: string;
  code: string;
  placedAt: string;
  paymentMethod: PaymentMethod;
  paymentStatus: string;
  total: number;
  /** Sum of recorded payments. */
  paid: number;
  balance: number;
  /** Payment dates, oldest first; the receipt shows the last one. */
  paymentDates: string[];
  /** The signed PDF link, site-relative or absolute. */
  url: string;
};

/**
 * The text staff send with an invoice or receipt link from the admin order
 * page: header, order facts, a line above the total, the PDF and Track Order
 * links. No address or phone: WhatsApp already shows who it goes to.
 */
export function buildDocumentMessage(
  kind: DocumentKind,
  order: DocumentMessageInput,
): string {
  const number = `${
    kind === "invoice"
      ? commerceConfig.invoicePrefix
      : commerceConfig.receiptPrefix
  }-${orderNumber(order.code)}`;
  const method = checkoutConfig.paymentOptions[order.paymentMethod].label;
  const pdf = new URL(order.url, siteConfig.url).href;
  const track = `${siteConfig.url}/track-order?code=${encodeURIComponent(order.code)}`;
  const days = commerceConfig.documentLinkDays;

  const blocks =
    kind === "invoice"
      ? invoiceBlocks(order, { number, method })
      : receiptBlocks(order, { number, method });
  const t = whatsappConfig.messages[kind];

  return [
    ...blocks,
    [t.pdf, pdf].join("\n"),
    [t.track, track].join("\n"),
    fillMessage(t.linkNote, { days }),
  ].join("\n\n");
}

function invoiceBlocks(
  order: DocumentMessageInput,
  { number, method }: { number: string; method: string },
): string[] {
  const t = whatsappConfig.messages.invoice;
  const settled =
    order.paymentStatus === "paid"
      ? t.paidInFull
      : order.paid > 0
        ? fillMessage(t.paidPartly, {
            paid: formatLKR(order.paid),
            amount: formatLKR(order.balance),
          })
        : fillMessage(t.balance, { amount: formatLKR(order.balance) });

  return [
    [t.brand, fillMessage(t.title, { number })].join("\n"),
    [fillMessage(t.greeting, { name: order.name }), t.intro].join("\n"),
    [
      fillMessage(t.orderId, { orderCode: order.code }),
      fillMessage(t.date, { date: formatDate(order.placedAt) }),
      fillMessage(t.payment, { method }),
      t.divider,
      fillMessage(t.total, { amount: formatLKR(order.total) }),
      settled,
    ].join("\n"),
  ];
}

function receiptBlocks(
  order: DocumentMessageInput,
  { number, method }: { number: string; method: string },
): string[] {
  const t = whatsappConfig.messages.receipt;
  const paidOn = order.paymentDates.at(-1);

  return [
    [t.brand, fillMessage(t.title, { number })].join("\n"),
    [fillMessage(t.greeting, { name: order.name }), t.intro].join("\n"),
    [
      fillMessage(t.orderId, { orderCode: order.code }),
      ...(paidOn ? [fillMessage(t.paidOn, { date: formatDate(paidOn) })] : []),
      fillMessage(t.payment, { method }),
      t.divider,
      fillMessage(t.totalPaid, { amount: formatLKR(order.paid) }),
      t.status,
    ].join("\n"),
  ];
}
