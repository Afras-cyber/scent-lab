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
  paymentMethods: ["cod", "bank_transfer"],
  bankTransfer: {
    bankName: "Commercial Bank",
    accountName: "M.A.A Mohammed",
    accountNumber: "8000576266",
    branch: "Mawanella",
  },
  deliveryEstimate: { colombo: "1–2 days", other: "2–4 days" },
} as const satisfies CommerceConfig;
