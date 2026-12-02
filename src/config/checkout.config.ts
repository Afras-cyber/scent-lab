import type { CheckoutConfig } from "./schema";

// Cart drawer, quick checkout and order success copy (labels from the Figma
// "Cart drawer — quick checkout (no account)" export). Nothing is sent to the
// customer automatically, so no copy may promise an SMS or WhatsApp message.
export const checkoutConfig = {
  drawer: {
    title: "Your Cart",
    // {count}
    itemCount: { one: "{count} item", other: "{count} items" },
    remove: "Remove",
    unavailable: "No longer available. Remove it to continue.",
    soldOut: "Sold out. Remove it to continue.",
    // {count}
    onlyLeft: "Only {count} left. Lower the quantity to continue.",
    loadError: "We couldn't load your cart.",
    retry: "Try again",
    empty: {
      title: "Your cart is empty",
      text: "Find a scent you love and it will wait for you here.",
      cta: { label: "Shop all perfumes", href: "/shop" },
    },
  },

  freeDelivery: {
    // {amount}
    remaining: "Add {amount} more for FREE islandwide delivery",
    unlocked: "You unlocked FREE islandwide delivery!",
  },

  form: {
    title: "Delivery details — no account needed",
    name: { label: "Full name", placeholder: "Your full name" },
    phone: { label: "Phone number", placeholder: "07X XXX XXXX" },
    district: { label: "District", placeholder: "Select district" },
    city: { label: "City / town", placeholder: "e.g. Dehiwala" },
    address: { label: "Delivery address", placeholder: "House no, street" },
    notes: {
      label: "Order notes (optional)",
      placeholder: "Landmark, best time to deliver…",
    },
    payment: "Payment",
  },

  paymentOptions: {
    cod: { label: "Cash on Delivery", text: "Pay when your order arrives" },
    bank_transfer: {
      label: "Bank Transfer",
      text: "Share your slip on WhatsApp",
    },
  },

  summary: {
    subtotal: "Subtotal",
    delivery: "Delivery",
    deliveryPending: "Select district",
    free: "FREE",
    total: "Total",
  },

  // {method}
  placeOrder: "Place Order — {method}",
  placing: "Placing your order…",
  verifying: "Checking your browser…",
  footnote:
    "Your Order ID appears on the next page. Track it anytime with your phone number — no login.",

  errors: {
    INVALID_INPUT: "Please check your details and try again.",
    VARIANT_UNAVAILABLE:
      "An item in your cart is no longer available. Remove it to continue.",
    INSUFFICIENT_STOCK:
      "We don't have enough stock for an item. Lower the quantity to continue.",
    UNKNOWN_DISTRICT:
      "We can't deliver to that district online yet. Please order on WhatsApp.",
    RATE_LIMITED:
      "Too many attempts. Please wait a few minutes and try again, or order on WhatsApp.",
    BOT_CHECK_FAILED:
      "We couldn't verify your browser. Please try again, or order on WhatsApp.",
    SERVER_ERROR:
      "Something went wrong. Please try again, or order on WhatsApp.",
  },

  success: {
    eyebrow: "Order placed",
    title: "Thank you for your order",
    orderId: "Order ID",
    total: "Total",
    payment: "Payment",
    items: "Items",
    saveNote:
      "Save your Order ID. You need it with your phone number to track the order.",
    // {total}
    codNote: "Please keep {total} ready when your order arrives.",
    bank: {
      title: "Bank transfer details",
      // {total}, {orderCode}
      text: "Transfer {total} and send the slip on WhatsApp with your Order ID {orderCode}. We dispatch once it is verified.",
      bankName: "Bank",
      accountName: "Account name",
      accountNumber: "Account number",
      branch: "Branch",
    },
    confirmWhatsapp: "Confirm on WhatsApp",
    sendSlip: "Send slip on WhatsApp",
    invoice: "Download invoice",
    track: "Track order",
    continue: "Continue shopping",
    // Shown when the page is opened without the checkout cookie (e.g. a
    // shared link): no order details, just the next steps.
    generic:
      "Your order is with us. Track it anytime with your Order ID and phone number.",
  },
} as const satisfies CheckoutConfig;
