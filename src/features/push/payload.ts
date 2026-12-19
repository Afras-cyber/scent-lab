// The message a push carries to the admin service worker
// (`public/admin/sw.js`). Encrypted end to end: the push service can't
// read it. No phone or address.

export type PushPayload = {
  title: string;
  body: string;
  /** One notification per order: the in-tab alert uses the same tag. */
  tag: string;
  /** Where clicking it goes. */
  url: string;
};

export function pushPayload(
  orderId: string,
  code: string,
  text: { title: string; body: string },
): PushPayload {
  return {
    title: text.title,
    body: text.body,
    tag: orderId,
    url: `/admin/orders/${encodeURIComponent(code)}`,
  };
}
