import type { SiteConfig } from "./schema";

// Brand and contact details. Change the phone, WhatsApp number or logo here
// only; components read them from `@/config`.
// Values containing TODO or **** fail the production build (see schema.ts).
// The live address. On Vercel: the project's production domain, which Vercel
// sets at build time (scent-lab-eight.vercel.app now; ayadscentlab.com once it
// is attached to the project and redeployed). Elsewhere (local dev, CI): the
// launch domain. The NEXT_PUBLIC_ name is spelled out so Next inlines it into
// browser bundles, keeping server and client links identical.
const domain =
  process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL ||
  process.env.VERCEL_PROJECT_PRODUCTION_URL ||
  "ayadscentlab.com";

export const siteConfig = {
  name: "AYAD",
  legalName: "AYAD Scent Lab",
  tagline: "Smell Expensive. Feel Confident.",
  description:
    "Long-lasting oud, musk and amber attars and Arabic-inspired perfumes in Sri Lanka. Island-wide delivery with cash on delivery or bank transfer.",
  url: `https://${domain}`,
  domain,
  language: "en",
  locale: "en-LK",
  timezone: "Asia/Colombo",
  currency: { code: "LKR", symbol: "Rs", decimals: 0 },

  brand: {
    themeColor: "#081B1A",
    backgroundColor: "#F6F4EE",
    logo: {
      dark: "/images/web/logo/ayad-logo-dark.svg",
      light: "/images/web/logo/ayad-logo-light.svg",
      compactDark: "/images/web/logo/ayad-logo-compact-dark.svg",
      compactLight: "/images/web/logo/ayad-logo-compact-light.svg",
      fullDark: "/images/web/logo/ayad-logo-full-dark.svg",
      darkPng: "/images/web/logo/ayad-logo-dark.png",
      printLight: "/images/web/logo/ayad-logo-light-flat.svg",
      square: "/images/web/logo/ayad-logo-square.png",
    },
  },

  contact: {
    phoneDisplay: "+94 76 776 4455",
    phoneE164: "+94767764455",
    whatsapp: {
      display: "+94 76 776 4455",
      number: "94767764455",
      defaultMessage: "Hello AYAD,\nI need help choosing a scent.",
    },
    // Empty hides it everywhere: the client doesn't want an email address
    // public for now. Set it (e.g. "hello@ayadscentlab.com") to show it again.
    email: "",
    hours: "Daily 10am – 10pm",
    // No shop address: the client asked to leave it off the site and documents.
  },

  // Invoice and receipt header: the business name and the WhatsApp number
  // (contact.whatsapp.display) only. No address or email, by client request.
  documents: {
    businessName: "AYAD SCENT LAB",
  },

  social: {
    instagram: "https://instagram.com/ayadscentlab",
    facebook: "",
    tiktok: "",
  },
} as const satisfies SiteConfig;
