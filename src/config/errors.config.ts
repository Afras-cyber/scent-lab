import type { ErrorsConfig } from "./schema";

// Copy for the storefront's 404 and error pages.
export const errorsConfig = {
  notFound: {
    title: "Page not found",
    eyebrow: "404",
    heading: "This scent has faded",
    text: "The page you're looking for has moved or no longer exists. The link may be old, or the product may have been retired.",
    shop: "Shop all perfumes",
    home: "Back to home",
  },
  error: {
    eyebrow: "Something went wrong",
    heading: "We couldn't load this page",
    text: "Please try again. If it keeps happening, message us on WhatsApp and we'll help you order.",
    retry: "Try again",
    whatsapp: "Chat on WhatsApp",
  },
} as const satisfies ErrorsConfig;
