import type { WhatsappConfig } from "./schema";

// WhatsApp is click-to-chat only: wa.me links open WhatsApp Web or the app
// with a prefilled message to the shop number in `site.config.ts`. No
// WhatsApp Business API, so nothing is sent automatically.
export const whatsappConfig = {
  messages: {
    product: "Hello AYAD, I'd like to order {product} ({size}).\n{url}",
    share: "{product} from AYAD: {url}",
    // Customer to shop from the success page: the whole order, one line per
    // template. Items stop with "+N more" if the message would get too long.
    orderConfirm: {
      intro: "Hello AYAD, I placed an order on the website. Please confirm.",
      orderId: "Order ID: {orderCode}",
      name: "Name: {name}",
      // {n}, {product}, {size}, {qty}, {total}
      item: "{n}. {product} ({size}) × {qty} = {total}",
      // {count}
      more: "+ {count} more (see the order on your system)",
      subtotal: "Subtotal: {amount}",
      // {amount}: what offers took off; only when there was an offer.
      savings: "Offer savings: {amount}",
      // {city}, {district}, {fee}
      courier: "Delivery: Courier to {city}, {district} · {fee}",
      free: "FREE",
      flash: "Delivery: Flash, I'll book an Uber or PickMe pickup",
      // {amount}: Cash on Delivery only, when staff charge it.
      handling: "Handling charges: {amount}",
      // {method}
      payment: "Payment: {method}",
      paymentSlip: "Payment: {method}, slip uploaded",
      total: "Total: {total}",
    },
    orderHelp: "Hello AYAD, I have a question about order {orderCode}.",
    notifyStock:
      "Hello AYAD, please tell me when {product} is back in stock.\n{url}",
    search: "Hello AYAD, I'm looking for “{query}”. Can you help me find it?",
    // Staff to customer, from the admin order page ("Send invoice" / "Send
    // receipt"). One line per template, built by lib/whatsapp/document-message.ts.
    // WhatsApp shows *text* in bold and _text_ in italics.
    invoice: {
      brand: "*AYAD SCENT LAB*",
      // {number}: INV-10482
      title: "*Invoice {number}*",
      greeting: "Hello {name},",
      intro: "Thank you for your order.",
      orderId: "*Order ID:* {orderCode}",
      // {date}: when the order was placed
      date: "*Date:* {date}",
      payment: "*Payment:* {method}",
      divider: "────────────────",
      total: "*Total:* {amount}",
      // One of these three under the total.
      balance: "*Balance due:* {amount}",
      paidPartly: "*Paid so far:* {paid} · *Balance due:* {amount}",
      paidInFull: "*Paid in full*",
      pdf: "*Your invoice (PDF):*",
      track: "*Track your order:*",
      // {days}
      linkNote:
        "_The invoice link works for {days} days. Get a new one anytime on Track Order._",
    },
    receipt: {
      brand: "*AYAD SCENT LAB*",
      // {number}: RCT-10482
      title: "*Receipt {number}*",
      greeting: "Hello {name},",
      intro: "Thank you, we have received your payment.",
      orderId: "*Order ID:* {orderCode}",
      // {date}: the last payment
      paidOn: "*Paid on:* {date}",
      payment: "*Payment:* {method}",
      divider: "────────────────",
      totalPaid: "*Total paid:* {amount}",
      status: "*Status:* Paid in full",
      pdf: "*Your receipt (PDF):*",
      track: "*Track your order:*",
      // {days}
      linkNote:
        "_The receipt link works for {days} days. Get a new one anytime on Track Order._",
    },
    customerChat: "Hello {name}, this is AYAD about your order {orderCode}.",
    reviewRequest:
      "Hello {name}, thank you for shopping with AYAD! How do you like your order {orderCode}? It takes less than a minute to leave a review, and it helps us a lot: {url}",
  },
} as const satisfies WhatsappConfig;
