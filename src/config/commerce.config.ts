import type { CommerceConfig } from "./schema";

// Defaults for checkout and delivery. Staff can override the delivery fees,
// the free-delivery threshold and the bank details in `site_settings`.
export const commerceConfig = {
  orderCodePrefix: "AYD", // AYD-10482
  invoicePrefix: "INV",
  receiptPrefix: "RCT",
  // Invoice/receipt PDF links expire after this many days. PDFs are built
  // when opened, never stored; Track Order always gives a fresh link.
  documentLinkDays: 14,
  maxQtyPerLine: 20,
  maxLinesPerOrder: 30,
  freeDeliveryThresholdLkr: 5000,
  lowStockThreshold: 5, // "Only 3 left" below this
  productsPerPage: 12,
  // Offered at checkout. Cash on Delivery stays in the database for old
  // orders and staff-recorded payments, but customers can't choose it.
  paymentMethods: ["bank_transfer"],
  // Shown at checkout in this order; pickup is listed as "Coming soon".
  deliveryMethods: ["courier", "flash", "pickup"],
  // Bank slip upload (the "payment-slips" bucket has the same limits).
  slip: {
    maxBytes: 5 * 1024 * 1024,
    types: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
  },
  bankTransfer: {
    bankName: "Commercial Bank",
    accountName: "M.A.A Mohammed",
    accountNumber: "8000576266",
    branch: "Mawanella",
  },
  deliveryEstimate: { colombo: "1–2 days", other: "2–4 days" },
} as const satisfies CommerceConfig;
