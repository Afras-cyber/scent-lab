import type { WhatsappConfig } from "./schema";

// WhatsApp is click-to-chat only: wa.me links open WhatsApp Web or the app
// with a prefilled message to the shop number in `site.config.ts`. No
// WhatsApp Business API, so nothing is sent automatically.
export const whatsappConfig = {
  messages: {
    product: "Hello AYAD, I'd like to order {product} ({size}).\n{url}",
    productOrder:
      "Hello AYAD, I'd like to order:\n{qty} × {product} ({size}) – {total}\n{url}",
    share: "{product} from AYAD: {url}",
    orderPlaced:
      "Hello AYAD, I just placed order {orderCode} (total {total}). Please confirm.",
    orderHelp: "Hello AYAD, I have a question about order {orderCode}.",
    notifyStock:
      "Hello AYAD, please tell me when {product} is back in stock.\n{url}",
    search: "Hello AYAD, I'm looking for “{query}”. Can you help me find it?",
    bankSlip:
      "Hello AYAD, here is my bank transfer slip for order {orderCode} (total {total}).",
    // Staff to customer, from the admin order page.
    invoice:
      "Hello {name}, thank you for your order {orderCode} (total {total}). Your invoice: {url}\nThe link is valid for {days} days. You can get a new one anytime on Track Order.",
    receipt:
      "Hello {name}, we received your payment for order {orderCode}. Your receipt: {url}\nThe link is valid for {days} days. You can get a new one anytime on Track Order.",
    customerChat: "Hello {name}, this is AYAD about your order {orderCode}.",
  },
} as const satisfies WhatsappConfig;
