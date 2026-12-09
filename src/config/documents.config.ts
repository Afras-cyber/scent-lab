import type { DocumentsConfig } from "./schema";

// Copy for the invoice and receipt PDFs. The header shows
// `site.documents.businessName` and the WhatsApp number only.
export const documentsConfig = {
  titles: { invoice: "Invoice", receipt: "Receipt" },
  number: { invoice: "Invoice no.", receipt: "Receipt no." },
  date: "Date",
  orderCode: "Order ID",
  billedTo: "Billed to",
  table: {
    item: "Item",
    quantity: "Qty",
    unitPrice: "Price",
    lineTotal: "Total",
  },
  subtotal: "Subtotal",
  // Under the total, only when offers lowered the prices. {amount}
  savings: "You saved {amount} with offers",
  delivery: "Delivery",
  deliveryMethods: {
    courier: "Courier",
    flash: "Flash pickup",
    pickup: "Store pickup",
  },
  free: "FREE",
  // Flash: the customer pays the Uber/PickMe rider, not us.
  flashFee: "Paid to your rider",
  handling: "Handling charges",
  total: "Total",
  payment: "Payment",
  paidStamp: "PAID",
  // {amount}, {date}
  paidOn: "Received {amount} on {date}",
  thanks: "Thank you for shopping with us.",
  // {url}
  trackNote: "Track your order anytime at {url}",
} as const satisfies DocumentsConfig;
