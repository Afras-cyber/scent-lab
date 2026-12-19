import type { ReviewsConfig } from "./schema";

// The review page customers open from the "Ask for review" WhatsApp link
// (/review/[token]). Track Order's review form keeps its copy in
// track.config.ts.
export const reviewsConfig = {
  // Review cards on the home and product pages.
  card: {
    verified: "Verified buyer",
    whatsapp: "via WhatsApp",
    shop: "About AYAD",
    voiceNote: "Voice note",
    play: "Play voice note from {name}",
    pause: "Pause voice note",
    screenshot: "View the WhatsApp message",
    screenshotAlt: "WhatsApp message from {name}",
    close: "Close",
    // A long review is cut to a few lines; this opens it in full.
    readMore: "Read more",
    readMoreLabel: "Read the full review from {name}",
    dialogTitle: "Review from {name}",
  },
  link: {
    title: "Review your order",
    eyebrow: "Your review",
    // {name}: the customer's first name.
    greeting: "Hi {name}, how was your order?",
    // {orderCode}
    order: "Order {orderCode}",
    intro:
      "Tap the stars and add a few words. It takes less than a minute and helps other customers choose.",
    ratingLegend: "Your rating for {product}",
    // One word per star, shown under the stars once picked.
    ratingWords: ["Poor", "Fair", "Good", "Very good", "Excellent"],
    stars: "{count} stars",
    bodyLabel: "Your review",
    bodyPlaceholder:
      "What do you like about the scent? How long does it last on you?",
    // {count}: characters still needed.
    bodyShort: "{count} more characters",
    shop: {
      title: "How was our service?",
      text: "Delivery, packing and help on WhatsApp.",
      optional: "Optional",
      placeholder: "How was the delivery and the packing?",
    },
    you: "Shown with your review",
    name: "Your name",
    location: "City",
    locationPlaceholder: "e.g. Kandy (optional)",
    done: "Thanks, already reviewed",
    submit: "Submit review",
    submitMany: "Submit {count} reviews",
    submitting: "Sending…",
    needOne: "Tap the stars on at least one item to send your review.",
    thanks: {
      // {name}
      title: "Thank you, {name}!",
      text: "Your review will appear on our website after a quick check. We really appreciate it.",
      shop: "Continue shopping",
      close: "Close",
    },
    states: {
      expired: {
        title: "This review link has expired",
        text: "Message us on WhatsApp and we'll send you a new one.",
      },
      notDelivered: {
        title: "Your order is on its way",
        text: "You can leave a review once your order has been dispatched. We'll be happy to hear what you think.",
      },
      allDone: {
        title: "You've already reviewed this order",
        text: "Thank you for sharing your thoughts with us.",
      },
      whatsapp: "Chat with us on WhatsApp",
      shop: "Continue shopping",
      whatsappMessage: "Hello AYAD,\nMy review link doesn't work anymore.",
    },
    errors: {
      INVALID_INPUT: "Please check your review and try again.",
      LINK_EXPIRED:
        "This review link has expired. Message us on WhatsApp for a new one.",
      NOT_REVIEWABLE: "This order can't be reviewed yet.",
      ALREADY_REVIEWED: "You've already reviewed this.",
      RATE_LIMITED: "Too many tries. Please wait a few minutes.",
      SERVER_ERROR: "Something went wrong. Please try again.",
    },
  },
} as const satisfies ReviewsConfig;
