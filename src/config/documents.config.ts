import type { DocumentsConfig } from "./schema";

// Copy for the invoice and receipt PDFs. The header shows
// `site.documents.businessName`, the WhatsApp number and the domain only.
export const documentsConfig = {
  titles: { invoice: "Invoice", receipt: "Receipt" },
  number: { invoice: "Invoice no.", receipt: "Receipt no." },
  date: "Issued",
  billedTo: "Billed to",
  orderDetails: "Order details",
  orderCode: "Order ID",
  orderDate: "Ordered",
  deliveredOn: "Delivered",
  status: "Status",
  statuses: {
    pending: "Order placed",
    confirmed: "Confirmed",
    packed: "Packed",
    dispatched: "Dispatched",
    delivered: "Delivered",
    cancelled: "Cancelled",
    returned: "Returned",
  },
  payment: "Payment",
  paymentMethod: "Method",
  paymentStates: {
    paid: "Paid in full",
    partial: "Partly paid",
    unpaid: "Unpaid",
    // Cash on Delivery before the courier collects it.
    cod: "Pay on delivery",
    refunded: "Refunded",
  },
  // Under the QR code, which opens Track Order with the Order ID filled in.
  qrCaption: "Scan to track your order",
  table: {
    index: "#",
    item: "Item",
    quantity: "Qty",
    listPrice: "Price",
    offerPrice: "Offer price",
    amount: "Amount",
  },
  // Before offers.
  itemsTotal: "Items total",
  offerDiscount: "Offer discount",
  // After offers.
  subtotal: "Subtotal",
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
  amountPaid: "Amount paid",
  balanceDue: "Balance due",
  payments: "Payments received",
  noPayments: "No payment received yet.",
  // Unpaid Cash on Delivery orders. {amount}
  codNote: "Please keep {amount} ready for the courier.",
  paidStamp: "PAID IN FULL",
  // Under the receipt title.
  receivedInFull: "Payment received in full",
  thanks: "Thank you for shopping with us.",
  // {whatsapp}, {site}
  questions: "Questions? WhatsApp {whatsapp} · {site}",
  computerGenerated:
    "This is a computer-generated document. No signature is required.",
  // {page}, {pages}
  page: "Page {page} of {pages}",
} as const satisfies DocumentsConfig;
