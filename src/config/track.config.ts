import type { TrackConfig } from "./schema";

// Copy for /track-order (spec §12).
export const trackConfig = {
  page: {
    eyebrow: "No login needed",
    title: "Track your order",
    text: "Enter your Order ID and the phone number you used at checkout to see where your perfume is right now.",
    description:
      "Track your AYAD order with your Order ID and phone number. No account needed.",
  },

  form: {
    title: "Where is my order?",
    code: { label: "Order ID", placeholder: "e.g. AYD-10482" },
    phone: { label: "Phone number", placeholder: "07X XXX XXXX" },
    submit: "Track my order",
    submitting: "Finding your order…",
    verifying: "Checking your browser…",
    hint: "Your Order ID is on the order confirmation page and in our WhatsApp messages.",
  },

  errors: {
    INVALID_INPUT: "Please check your Order ID and phone number.",
    NOT_FOUND: "We could not find an order with those details.",
    CHALLENGE_REQUIRED: "Please complete the check below, then try again.",
    RATE_LIMITED: "Too many tries. Please wait a few minutes and try again.",
    SERVER_ERROR:
      "Something went wrong. Please try again, or ask us on WhatsApp.",
  },

  result: {
    orderId: "Order ID",
    placed: "Placed",
    live: "This page refreshes every 30 seconds.",
    timeline: "Order status",
    details: "Order details",
    payment: "Payment",
    city: "Delivery",
    total: "Total",
    items: "Items",
    help: "Ask about this order",
    another: "Track another order",
    documents: "Documents",
    invoice: "Download invoice",
    receipt: "Download receipt",
  },

  // After an expired invoice/receipt link (/track-order?code=…&link=expired).
  expiredLink:
    "That invoice link has expired. Enter your phone number to get a new one.",

  // Delivered orders: one review per product, moderated before it shows.
  review: {
    title: "Review your order",
    text: "Tell other customers what you thought. We read every review before it goes on the site.",
    write: "Write a review",
    done: "Reviewed. Thank you!",
    rating: "Your rating",
    // {count}
    stars: "{count} out of 5 stars",
    reviewTitle: "Title (optional)",
    reviewTitlePlaceholder: "e.g. Lasts all day",
    body: "Your review",
    bodyPlaceholder: "How does it smell? How long does it last?",
    name: "Name to show",
    location: "City (optional)",
    locationPlaceholder: "e.g. Kandy",
    submit: "Send review",
    submitting: "Sending…",
    cancel: "Cancel",
    thanks:
      "Thank you! Your review will appear on the site once we have checked it.",
    errors: {
      INVALID_INPUT: "Please check your review and try again.",
      LINK_EXPIRED:
        "This page has been open too long. Track your order again to write a review.",
      NOT_REVIEWABLE: "This product can't be reviewed for this order.",
      ALREADY_REVIEWED: "You have already reviewed this product. Thank you!",
      RATE_LIMITED: "Too many reviews from this network. Please try later.",
      SERVER_ERROR: "Something went wrong. Please try again.",
    },
  },

  // The timeline, in order. Cancelled and returned orders show a note instead.
  statuses: {
    pending: "Order placed",
    confirmed: "Confirmed",
    packed: "Packed",
    dispatched: "Dispatched",
    delivered: "Delivered",
    cancelled: "Cancelled",
    returned: "Returned",
  },
  closedNotes: {
    cancelled:
      "This order was cancelled. Message us on WhatsApp if you have any questions.",
    returned:
      "This order was returned to us. Message us on WhatsApp if you have any questions.",
  },

  // {city}
  deliveryMethods: {
    courier: "Courier to {city}",
    flash: "Flash · you arrange the pickup",
    pickup: "Store pickup",
  },

  paymentStatuses: {
    unpaid: "Not paid yet",
    codUnpaid: "Pay on delivery",
    awaiting_verification: "Verifying your transfer",
    paid: "Paid",
    refunded: "Refunded",
  },
} as const satisfies TrackConfig;
