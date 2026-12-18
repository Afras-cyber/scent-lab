import {
  checkoutConfig,
  siteConfig,
  whatsappConfig,
  type DeliveryMethod,
  type PaymentMethod,
} from "@/config";
import { formatLKR } from "@/lib/format";

import { fillMessage } from "./link";

const t = whatsappConfig.messages.orderConfirm;

/**
 * Long prefilled texts make wa.me links unreliable on some phones, so the
 * item list stops ("+ N more") before the message passes this many characters.
 */
export const ORDER_MESSAGE_MAX = 1500;

export type OrderMessageInput = {
  code: string;
  name: string;
  city: string;
  district: string;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  hasSlip: boolean;
  subtotal: number;
  /** Offer savings, already taken off the subtotal. */
  discount: number;
  deliveryFee: number;
  /** Cash on Delivery handling charges; 0 when none. */
  handlingFee: number;
  total: number;
  items: {
    name: string;
    label: string;
    quantity: number;
    price: number;
    /** Snapshot at order time; null for orders placed before it was kept. */
    slug: string | null;
  }[];
};

/**
 * The message a customer sends the shop from the success page: order ID,
 * name, every item with its link, delivery, payment and total. No street
 * address or phone: the shop has the order, and WhatsApp shows the number.
 */
export function buildOrderConfirmMessage(
  order: OrderMessageInput,
  max = ORDER_MESSAGE_MAX,
): string {
  // Blocks separated by a blank line: title, who, what, how much.
  const head = [
    fillMessage(t.title, { orderCode: order.code }),
    "",
    t.intro,
    "",
    fillMessage(t.name, { name: order.name }),
    "",
    t.itemsHeading,
  ].join("\n");

  const method = checkoutConfig.paymentOptions[order.paymentMethod].label;
  const tail = [
    fillMessage(t.subtotal, { amount: formatLKR(order.subtotal) }),
    ...(order.discount > 0
      ? [fillMessage(t.savings, { amount: formatLKR(order.discount) })]
      : []),
    order.deliveryMethod === "flash"
      ? t.flash
      : fillMessage(t.courier, {
          city: order.city,
          district: order.district,
          fee: order.deliveryFee === 0 ? t.free : formatLKR(order.deliveryFee),
        }),
    ...(order.handlingFee > 0
      ? [fillMessage(t.handling, { amount: formatLKR(order.handlingFee) })]
      : []),
    fillMessage(order.hasSlip ? t.paymentSlip : t.payment, { method }),
    t.divider,
    fillMessage(t.total, { total: formatLKR(order.total) }),
  ].join("\n");

  const lines = order.items.map((item, i) => {
    const line = fillMessage(t.item, {
      n: i + 1,
      product: item.name,
      size: item.label,
      qty: item.quantity,
      total: formatLKR(item.price * item.quantity),
    });
    return item.slug
      ? `${line}\n   ${siteConfig.url}/product/${item.slug}`
      : line;
  });

  // Keep whole items while they fit, leaving room for the "+ N more" line.
  const more = (count: number) => fillMessage(t.more, { count });
  const kept: string[] = [];
  // The items join the heading with one newline, the tail with a blank line.
  let length = head.length + tail.length + 3;
  for (const [i, line] of lines.entries()) {
    const remaining = lines.length - i - 1;
    const reserve = remaining > 0 ? more(remaining).length + 1 : 0;
    if (length + line.length + 1 + reserve > max) break;
    kept.push(line);
    length += line.length + 1;
  }
  if (kept.length < lines.length) kept.push(more(lines.length - kept.length));

  return `${head}\n${kept.join("\n")}\n\n${tail}`;
}
