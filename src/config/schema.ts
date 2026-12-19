import { z } from "zod";

// Zod schemas for every file in src/config. Config files use
// `as const satisfies <Type>` for autocomplete; `validateConfig()` re-checks
// the values at build time, and in strict mode rejects leftover placeholders.

const url = z.url({ protocol: /^https$/ });
const optionalUrl = z.union([z.literal(""), url]);
const optionalEmail = z.union([z.literal(""), z.email()]);
const href = z
  .string()
  .regex(/^\/(?!\/)/, "Internal links must start with a single /");

const link = z.object({
  label: z.string().min(1),
  href,
});

const linkGroup = z.object({
  title: z.string().min(1),
  links: z.array(link).min(1).readonly(),
  viewAll: href.optional(),
});

export const siteConfigSchema = z.object({
  name: z.string().min(1),
  legalName: z.string().min(1),
  tagline: z.string().min(1),
  description: z.string().min(50).max(200),
  url,
  // A host name only: no protocol, path or trailing slash.
  domain: z
    .string()
    .regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/, "Domain must be a bare host name"),
  language: z.string().length(2),
  locale: z.string().min(2),
  timezone: z.string().min(1),
  currency: z.object({
    code: z.literal("LKR"),
    symbol: z.string().min(1),
    decimals: z.literal(0),
  }),
  brand: z.object({
    themeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    // Files in public/. `dark` / `light` is AYAD + SCENT LAB + bottle, the
    // site lockup; `compact` is AYAD + bottle for tight spots (admin sidebar);
    // `full` adds the tagline; `darkPng` is AYAD + SCENT LAB (share image);
    // `square` is the icon for search engines.
    logo: z.object({
      dark: z.string().regex(/^\/.+\.svg$/),
      light: z.string().regex(/^\/.+\.svg$/),
      compactDark: z.string().regex(/^\/.+\.svg$/),
      compactLight: z.string().regex(/^\/.+\.svg$/),
      fullDark: z.string().regex(/^\/.+\.(svg|png)$/),
      darkPng: z.string().regex(/^\/.+\.png$/),
      printLight: z.string().regex(/^\/.+\.svg$/),
      square: z.string().regex(/^\/.+\.png$/),
    }),
  }),
  contact: z.object({
    phoneDisplay: z.string().min(1),
    phoneE164: z
      .string()
      .regex(/^\+94\d{9}$/, "Use E.164, for example +94771234567"),
    whatsapp: z.object({
      display: z.string().min(1),
      number: z
        .string()
        .regex(/^94\d{9}$/, "Digits only, country code first, no +"),
      defaultMessage: z.string().min(1),
    }),
    email: optionalEmail,
    hours: z.string().min(1),
  }),
  documents: z.object({
    businessName: z.string().min(1),
  }),
  social: z.object({
    instagram: optionalUrl,
    facebook: optionalUrl,
    tiktok: optionalUrl,
  }),
});

export const paymentMethodSchema = z.enum(["cod", "bank_transfer"]);
// Mirrors the `product_type` enum in Postgres.
export const productTypeSchema = z.enum([
  "decant",
  "full_bottle",
  "miniature",
  "pocket",
]);
export const deliveryMethodSchema = z.enum(["courier", "flash", "pickup"]);

export const commerceConfigSchema = z.object({
  orderCodePrefix: z.string().regex(/^[A-Z]{2,5}$/),
  invoicePrefix: z.string().regex(/^[A-Z]{2,5}$/),
  receiptPrefix: z.string().regex(/^[A-Z]{2,5}$/),
  documentLinkDays: z.int().min(1).max(90),
  reviewLinkDays: z.int().min(1).max(180),
  maxQtyPerLine: z.int().min(1).max(20),
  maxLinesPerOrder: z.int().min(1).max(50),
  freeDeliveryThresholdLkr: z.int().nonnegative(),
  freeDeliveryTypes: z.array(productTypeSchema).readonly(),
  lowStockThreshold: z.int().min(1),
  productsPerPage: z.int().min(4).max(48),
  paymentMethods: z.array(paymentMethodSchema).min(1).readonly(),
  deliveryMethods: z.array(deliveryMethodSchema).min(1).readonly(),
  slip: z.object({
    maxBytes: z
      .int()
      .min(1)
      .max(5 * 1024 * 1024),
    types: z
      .array(
        z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]),
      )
      .min(1)
      .readonly(),
  }),
  bankTransfer: z.object({
    bankName: z.string(),
    accountName: z.string(),
    accountNumber: z.string(),
    branch: z.string(),
  }),
  deliveryEstimate: z.object({
    colombo: z.string().min(1),
    other: z.string().min(1),
  }),
});

// Prefilled texts for wa.me links (customer to shop, and staff to customer). `{token}` values are
// filled in when the link is built; the general help text is
// `site.contact.whatsapp.defaultMessage`.
const waMessage = z.string().min(1).max(1000);

export const whatsappConfigSchema = z.object({
  messages: z.object({
    product: waMessage, // {product}, {size}, {url}
    share: waMessage, // {product}, {url}
    orderConfirm: z.object({
      title: waMessage.includes("{orderCode}"),
      intro: waMessage,
      name: waMessage.includes("{name}"),
      itemsHeading: waMessage,
      item: waMessage
        .includes("{n}")
        .includes("{product}")
        .includes("{qty}")
        .includes("{total}"), // {n}, {product}, {size}, {qty}, {total}
      more: waMessage.includes("{count}"),
      subtotal: waMessage.includes("{amount}"),
      savings: waMessage.includes("{amount}"),
      courier: waMessage.includes("{fee}"), // {city}, {district}, {fee}
      free: waMessage,
      flash: waMessage,
      handling: waMessage.includes("{amount}"),
      payment: waMessage.includes("{method}"),
      paymentSlip: waMessage.includes("{method}"),
      divider: waMessage,
      total: waMessage.includes("{total}"),
    }),
    orderHelp: waMessage, // {orderCode}
    notifyStock: waMessage, // {product}, {url}
    search: waMessage, // {query}
    invoice: z.object({
      brand: waMessage,
      title: waMessage.includes("{number}"),
      greeting: waMessage.includes("{name}"),
      intro: waMessage,
      orderId: waMessage.includes("{orderCode}"),
      date: waMessage.includes("{date}"),
      payment: waMessage.includes("{method}"),
      divider: waMessage,
      total: waMessage.includes("{amount}"),
      balance: waMessage.includes("{amount}"),
      paidPartly: waMessage.includes("{paid}").includes("{amount}"),
      paidInFull: waMessage,
      pdf: waMessage,
      track: waMessage,
      linkNote: waMessage.includes("{days}"),
    }),
    receipt: z.object({
      brand: waMessage,
      title: waMessage.includes("{number}"),
      greeting: waMessage.includes("{name}"),
      intro: waMessage,
      orderId: waMessage.includes("{orderCode}"),
      paidOn: waMessage.includes("{date}"),
      payment: waMessage.includes("{method}"),
      divider: waMessage,
      totalPaid: waMessage.includes("{amount}"),
      status: waMessage,
      pdf: waMessage,
      track: waMessage,
      linkNote: waMessage.includes("{days}"),
    }),
    customerChat: waMessage, // {name}, {orderCode}
    reviewRequest: waMessage.includes("{url}"), // {name}, {orderCode}, {url}
  }),
});

const topBarItem = z.object({
  label: z.string().min(1),
  short: z.string().min(1).optional(),
  icon: z.enum(["truck", "cash", "shield", "bank"]),
});

export const navigationConfigSchema = z.object({
  // Desktop: `left` at the start, `center` in the middle, then the phone and
  // Track Order. Mobile shows `left` only, using `short` when set.
  topBar: z.object({
    left: z.array(topBarItem).min(1).readonly(),
    center: z.array(topBarItem).readonly(),
  }),
  // WhatsApp call-to-action labels in the nav row and the floating button.
  whatsappCta: z.object({
    nav: z.string().min(1),
    float: z.string().min(1),
  }),
  mainNav: z
    .array(link.extend({ badge: z.string().optional() }))
    .min(1)
    .readonly(),
  megaMenu: z.object({
    groups: z.array(linkGroup).min(1).readonly(),
    featured: z.object({
      eyebrow: z.string().min(1),
      title: z.string().min(1),
      text: z.string().min(1),
      cta: link,
    }),
  }),
  footer: z.object({
    blurb: z.string().min(1),
    groups: z.array(linkGroup).min(1).readonly(),
    // Small links in the bottom row (Terms, Privacy).
    legal: z.array(link).readonly(),
  }),
  bottomNav: z
    .array(
      z.object({
        label: z.string().min(1),
        // Omitted for the Cart item (opens the drawer) and the WhatsApp
        // item (links to wa.me).
        href: href.optional(),
        icon: z.enum(["home", "shop", "cart", "whatsapp", "track"]),
      }),
    )
    .length(5)
    .readonly(),
});

export const seoConfigSchema = z.object({
  titleTemplate: z.string().includes("%s"),
  defaultTitle: z.string().min(1).max(70),
  // The generated share image (app/opengraph-image.tsx).
  ogImage: z.object({
    alt: z.string().min(1),
    line: z.string().min(1).max(60),
    photo: z.string().regex(/^\/.+\.jpe?g$/),
  }),
  descriptions: z.object({
    product: z.string().includes("{name}"),
    productPrice: z.string().includes("{price}"),
    from: z.string(),
    gender: z.object({
      men: z.string(),
      women: z.string(),
      unisex: z.string(),
    }),
    notes: z.string().includes("{list}"),
    and: z.string().min(1),
    collection: z.string().includes("{name}"),
    collectionEmpty: z.string().includes("{name}"),
    collectionSuffix: z.string().includes("{price}"),
  }),
  twitterHandle: z.string(),
  // The content of Google Search Console's "HTML tag" verification method
  // (only the code, not the whole <meta> tag). Empty: no tag.
  googleSiteVerification: z.string().regex(/^[\w-]*$/),
  noIndexPaths: z.array(href).readonly(),
});

export const comingSoonConfigSchema = z.object({
  // ISO timestamp with its offset, e.g. "2026-12-23T10:00:00+05:30".
  launchAt: z.iso.datetime({ offset: true }),
  title: z.string().min(1),
  description: z.string().min(1),
  eyebrow: z.string().min(1),
  heading: z.string().min(1),
  text: z.string().min(1),
  launch: z.string().min(1),
  countdown: z.object({
    label: z.string().min(1),
    units: z.object({
      days: z.string().min(1),
      hours: z.string().min(1),
      minutes: z.string().min(1),
      seconds: z.string().min(1),
    }),
    live: z.string().min(1),
    liveCta: z.string().min(1),
  }),
  whatsapp: z.string().min(1),
  whatsappMessage: z.string().min(1),
  footer: z.string().min(1),
});

const reviewErrors = z.object({
  INVALID_INPUT: z.string().min(1),
  LINK_EXPIRED: z.string().min(1),
  NOT_REVIEWABLE: z.string().min(1),
  ALREADY_REVIEWED: z.string().min(1),
  RATE_LIMITED: z.string().min(1),
  SERVER_ERROR: z.string().min(1),
});
const stateCopy = z.object({
  title: z.string().min(1),
  text: z.string().min(1),
});

export const reviewsConfigSchema = z.object({
  card: z.object({
    verified: z.string().min(1),
    whatsapp: z.string().min(1),
    shop: z.string().min(1),
    voiceNote: z.string().min(1),
    play: z.string().includes("{name}"),
    pause: z.string().min(1),
    screenshot: z.string().min(1),
    screenshotAlt: z.string().includes("{name}"),
    close: z.string().min(1),
    readMore: z.string().min(1),
    readMoreLabel: z.string().includes("{name}"),
    dialogTitle: z.string().includes("{name}"),
  }),
  link: z.object({
    title: z.string().min(1),
    eyebrow: z.string().min(1),
    greeting: z.string().includes("{name}"),
    order: z.string().includes("{orderCode}"),
    intro: z.string().min(1),
    ratingLegend: z.string().includes("{product}"),
    ratingWords: z.array(z.string().min(1)).length(5).readonly(),
    stars: z.string().includes("{count}"),
    bodyLabel: z.string().min(1),
    bodyPlaceholder: z.string().min(1),
    bodyShort: z.string().includes("{count}"),
    shop: z.object({
      title: z.string().min(1),
      text: z.string().min(1),
      optional: z.string().min(1),
      placeholder: z.string().min(1),
    }),
    you: z.string().min(1),
    name: z.string().min(1),
    location: z.string().min(1),
    locationPlaceholder: z.string().min(1),
    done: z.string().min(1),
    submit: z.string().min(1),
    submitMany: z.string().includes("{count}"),
    submitting: z.string().min(1),
    needOne: z.string().min(1),
    thanks: z.object({
      title: z.string().includes("{name}"),
      text: z.string().min(1),
      shop: z.string().min(1),
      close: z.string().min(1),
    }),
    states: z.object({
      expired: stateCopy,
      notDelivered: stateCopy,
      allDone: stateCopy,
      whatsapp: z.string().min(1),
      shop: z.string().min(1),
      whatsappMessage: z.string().min(1),
    }),
    errors: reviewErrors,
  }),
});

export const errorsConfigSchema = z.object({
  notFound: z.object({
    title: z.string().min(1),
    eyebrow: z.string().min(1),
    heading: z.string().min(1),
    text: z.string().min(1),
    shop: z.string().min(1),
    home: z.string().min(1),
  }),
  error: z.object({
    eyebrow: z.string().min(1),
    heading: z.string().min(1),
    text: z.string().min(1),
    retry: z.string().min(1),
    whatsapp: z.string().min(1),
  }),
});

export const featuresConfigSchema = z.object({
  darkMode: z.boolean(),
  reviews: z.boolean(),
  newsletter: z.boolean(),
  welcome: z.boolean(),
  turnstile: z.boolean(),
  snow: z.object({
    enabled: z.boolean(),
    from: z.iso.datetime({ offset: true }),
    until: z.iso.datetime({ offset: true }),
  }),
});

const slugRef = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const sectionHeading = {
  eyebrow: z.string().min(1),
  title: z.string().min(1),
};

export const homeConfigSchema = z.object({
  collections: z.object({
    ...sectionHeading,
    viewAll: link,
    flagshipEyebrow: z.string().min(1),
  }),
  trending: z.object({
    ...sectionHeading,
    viewAll: link,
    // Each tab filters by gender or by collection slug.
    tabs: z
      .array(
        z.union([
          z.object({
            label: z.string().min(1),
            gender: z.enum(["men", "women", "unisex"]),
          }),
          z.object({ label: z.string().min(1), collection: slugRef }),
        ]),
      )
      .min(1)
      .readonly(),
  }),
  discoveryPromo: z.object({
    eyebrow: z.string().min(1),
    productSlug: slugRef,
    text: z.string().min(1),
    ctaLabel: z.string().min(1),
  }),
  helpPromo: z.object({
    ...sectionHeading,
    text: z.string().min(1),
    ctaLabel: z.string().min(1),
  }),
  budget: z.object({
    ...sectionHeading,
    tiers: z
      .array(
        z.object({
          kind: z.enum(["under", "from"]),
          amount: z.int().positive(),
          text: z.string().min(1),
        }),
      )
      .min(1)
      .readonly(),
  }),
  featuredCollection: z.object({
    ...sectionHeading,
    collectionSlug: slugRef,
    text: z.string().min(1),
    ctaLabel: z.string().min(1),
  }),
  whyAyad: z.object({
    ...sectionHeading,
    items: z
      .array(
        z.object({
          icon: z.enum(["drop", "clock", "cash", "truck"]),
          title: z.string().min(1),
          text: z.string().min(1),
        }),
      )
      .min(1)
      .readonly(),
  }),
  orderSteps: z.object({
    ...sectionHeading,
    steps: z
      .array(z.object({ title: z.string().min(1), text: z.string().min(1) }))
      .min(1)
      .readonly(),
  }),
  trackOrder: z.object({
    ...sectionHeading,
    text: z.string().min(1),
    formTitle: z.string().min(1),
    statuses: z.array(z.string().min(1)).min(1).readonly(),
  }),
  reviews: z.object(sectionHeading),
  newsletter: z.object({
    title: z.string().min(1),
    text: z.string().min(1),
  }),
  welcome: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    text: z.string().min(1),
    cta: z.string().min(1),
    link: z.object({
      label: z.string().min(1),
      href: z.string().startsWith("/"),
    }),
    close: z.string().min(1),
    storageKey: z.string().min(1),
    delayMs: z.number().int().nonnegative(),
    skipPaths: z.array(z.string().startsWith("/")),
  }),
});

const genderEnum = z.enum(["men", "women", "unisex"]);
const sortEnum = z.enum([
  "featured",
  "trending",
  "newest",
  "price-asc",
  "price-desc",
  "rating",
]);

export const shopConfigSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  breadcrumb: z.string().min(1),
  quickFilters: z
    .array(
      z.object({
        label: z.string().min(1),
        filters: z.object({
          gender: z.array(genderEnum).readonly().optional(),
          collection: z.array(slugRef).readonly().optional(),
          sale: z.literal(true).optional(),
        }),
      }),
    )
    .min(1)
    .readonly(),
  genderLabels: z.record(genderEnum, z.string().min(1)),
  types: z
    .array(z.object({ slug: slugRef, label: z.string().min(1) }))
    .readonly(),
  pricePresets: z
    .array(
      z.object({
        label: z.string().min(1),
        minPrice: z.int().positive().optional(),
        maxPrice: z.int().positive().optional(),
      }),
    )
    .readonly(),
  sortLabels: z.record(sortEnum, z.string().min(1)),
  noResults: z.object({
    title: z.string().min(1),
    text: z.string().min(1),
    whatsappMessage: z.string().min(1).max(1000),
    popularTitle: z.string().min(1),
    popularCollections: z
      .array(z.object({ label: z.string().min(1), slug: slugRef }))
      .readonly(),
  }),
});

// A chip that either fills the search field (`query`) or opens a page (`href`).
const searchChip = z.union([
  z.object({ label: z.string().min(1), query: z.string().min(1).max(80) }),
  z.object({ label: z.string().min(1), href }),
]);
const countUnit = z.object({
  one: z.string().min(1),
  other: z.string().min(1),
});

export const searchConfigSchema = z.object({
  placeholder: z.object({
    desktop: z.string().min(1),
    mobile: z.string().min(1),
  }),
  maxProducts: z.int().min(1).max(10),
  labels: z.object({
    recent: z.string().min(1),
    popular: z.string().min(1),
    quickLinks: z.string().min(1),
    perfumes: z.string().min(1),
    collections: z.string().min(1),
    notes: z.string().min(1),
    browse: z.string().min(1),
    seeAll: z.string().min(1), // {count}
  }),
  popularSearches: z.array(searchChip).readonly(),
  quickLinks: z
    .array(
      z.object({
        label: z.string().min(1),
        href,
        // Counted with the shop filter, e.g. "18 perfumes".
        filters: z.object({
          gender: z.array(genderEnum).readonly().optional(),
          collection: z.array(slugRef).readonly().optional(),
        }),
        unit: countUnit.optional(),
      }),
    )
    .readonly(),
  noResults: z.object({
    title: z.string().min(1), // {query}
    text: z.string().min(1),
    suggestions: z.array(searchChip).readonly(),
    whatsappLabel: z.string().min(1),
  }),
  page: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    eyebrow: z.string().min(1),
    resultsTitle: z.string().min(1), // {query}
    emptyTitle: z.string().min(1),
    emptyText: z.string().min(1),
    bestMatchLabel: z.string().min(1),
    popularEyebrow: z.string().min(1),
    popularTitle: z.string().min(1),
  }),
});

export const collectionsConfigSchema = z.object({
  index: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    eyebrow: z.string().min(1),
    heading: z.string().min(1),
    flagshipEyebrow: z.string().min(1),
    exploreLabel: z.string().min(1),
  }),
  detail: z.object({
    eyebrow: z.string().min(1),
    allLabel: z.string().min(1),
    listingTitle: z.string().min(1), // {name}
  }),
  // "22 attars" instead of "22 perfumes" for some collections.
  units: z.record(slugRef, countUnit),
  defaultUnit: countUnit,
});

const textItem = z.object({
  title: z.string().min(1),
  text: z.string().min(1),
});

export const productConfigSchema = z.object({
  buyBox: z.object({
    verifiedBuyers: z.string().min(1),
    inStock: z.string().min(1),
    inStockNote: z.string().min(1),
    lowStock: z.string().includes("{count}"),
    lowStockNote: z.string().min(1),
    outOfStock: z.string().min(1),
    outOfStockNote: z.string().min(1),
    size: z.string().min(1),
    soldOut: z.string().min(1),
    save: z.string().includes("{percent}"),
    quantity: z.string().min(1),
    addToCart: z.string().min(1),
    inCart: z.string().includes("{count}"),
    viewCart: z.string().min(1),
    inCartNote: z.string().includes("{count}"),
    notifyWhatsapp: z.string().min(1),
    notifyWhatsappNote: z.string().min(1),
    share: z.string().min(1),
    shareWhatsapp: z.string().min(1),
    copyLink: z.string().min(1),
    linkCopied: z.string().min(1),
  }),
  trustBadges: z
    .array(
      z.object({
        icon: z.enum(["cash", "truck", "shield", "clock"]),
        label: z.string().min(1),
      }),
    )
    .min(1)
    .max(4)
    .readonly(),
  specs: z.object({
    longevity: z.string().min(1),
    projection: z.string().min(1),
    bestFor: z.string().min(1),
    season: z.string().min(1),
  }),
  scentProfile: z.object({
    ...sectionHeading,
    pyramidTitle: z.string().min(1),
    tiers: z.object({
      top: z.string().min(1),
      heart: z.string().min(1),
      base: z.string().min(1),
    }),
    performanceTitle: z.string().min(1),
    metrics: z.object({
      longevity: z.string().min(1),
      projection: z.string().min(1),
      sweetness: z.string().min(1),
      freshness: z.string().min(1),
    }),
    levels: z.array(z.string().min(1)).length(5).readonly(),
    bestFor: z.string().min(1),
  }),
  details: z.object({
    description: z.string().min(1),
    sections: z.array(textItem).readonly(),
    faqTitle: z.string().min(1),
    faq: z
      .array(
        z.object({ question: z.string().min(1), answer: z.string().min(1) }),
      )
      .readonly(),
  }),
  reviews: z.object({
    ...sectionHeading,
    empty: z.string().min(1),
    writeReview: z.string().min(1),
    writeReviewHint: z.string().min(1),
  }),
  related: z.object(sectionHeading),
  quickView: z.object({
    viewDetails: z.string().min(1),
    error: z.string().min(1),
  }),
  decantBadge: z.object({
    size: z.string().min(1).max(8),
    detail: z.string().min(1).max(16),
  }),
  types: z.record(
    productTypeSchema,
    z.object({ label: z.string().min(1), plural: z.string().min(1) }),
  ),
});

const fieldCopy = z.object({
  label: z.string().min(1),
  placeholder: z.string().min(1),
});

const paymentOptionCopy = z.object({
  label: z.string().min(1),
  text: z.string().min(1),
});

export const checkoutConfigSchema = z.object({
  drawer: z.object({
    title: z.string().min(1),
    itemCount: z.object({
      one: z.string().includes("{count}"),
      other: z.string().includes("{count}"),
    }),
    remove: z.string().min(1),
    unavailable: z.string().min(1),
    soldOut: z.string().min(1),
    onlyLeft: z.string().includes("{count}"),
    loadError: z.string().min(1),
    retry: z.string().min(1),
    subtotal: z.string().min(1),
    deliveryAtCheckout: z.string().min(1),
    checkout: link,
    continue: z.string().min(1),
    empty: z.object({
      title: z.string().min(1),
      text: z.string().min(1),
      cta: link,
    }),
  }),
  freeDelivery: z.object({
    remaining: z.string().includes("{amount}").includes("{types}"),
    unlocked: z.string().min(1),
    noneCounted: z.string().includes("{amount}").includes("{types}"),
  }),
  page: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    breadcrumb: z.object({
      cart: z.string().min(1),
      details: z.string().min(1),
    }),
    secure: z.string().min(1),
    empty: z.object({
      title: z.string().min(1),
      text: z.string().min(1),
      cta: link,
    }),
  }),
  form: z.object({
    contact: z.object({ title: z.string().min(1), text: z.string().min(1) }),
    name: fieldCopy,
    phone: fieldCopy,
    whatsappSame: z.string().min(1),
    whatsapp: fieldCopy,
    email: fieldCopy,
    address: z.object({ title: z.string().min(1) }),
    district: fieldCopy.extend({ notInList: z.string().min(1) }),
    city: fieldCopy,
    street: fieldCopy,
    notes: fieldCopy,
    delivery: z.object({ title: z.string().min(1) }),
    payment: z.object({
      title: z.string().min(1),
      required: z.string().min(1),
    }),
    remember: z.object({
      label: z.string().min(1),
      filled: z.string().min(1),
      forget: z.string().min(1),
    }),
    terms: z.object({
      text: z.string().min(1),
      terms: link,
      and: z.string().min(1),
      privacy: link,
      required: z.string().min(1),
    }),
  }),
  deliveryOptions: z.object({
    courier: z.object({
      label: z.string().min(1),
      text: z.string().includes("{days}"),
      textNoDistrict: z.string().min(1),
    }),
    flash: z.object({
      label: z.string().min(1),
      badge: z.string().min(1),
      text: z.string().includes("{hours}").includes("{pickupArea}"),
      fee: z.string().min(1),
      unavailable: z.string().includes("{district}"),
      pickDistrict: z.string().min(1),
    }),
    pickup: z.object({
      label: z.string().min(1),
      badge: z.string().min(1),
      text: z.string().min(1),
    }),
  }),
  // One entry per payment method.
  paymentOptions: z.record(paymentMethodSchema, paymentOptionCopy),
  // Cash on Delivery needs a courier to collect the cash.
  codFlashNote: z.string().min(1),
  codHandlingNote: z.string().includes("{amount}"),
  bank: z.object({
    bankName: z.string().min(1),
    accountName: z.string().min(1),
    accountNumber: z.string().min(1),
    branch: z.string().min(1),
    copy: z.string().min(1),
    copied: z.string().min(1),
    note: z.string().min(1),
  }),
  slip: z.object({
    label: z.string().min(1),
    drop: z.string().min(1),
    hint: z.string().min(1),
    change: z.string().min(1),
    remove: z.string().min(1),
    preparing: z.string().min(1),
    required: z.string().min(1),
    invalid: z.string().min(1),
    tooLarge: z.string().min(1),
  }),
  summary: z.object({
    title: z.string().min(1),
    show: z.string().min(1),
    hide: z.string().min(1),
    subtotal: z.string().min(1),
    delivery: z.string().min(1),
    deliveryPending: z.string().min(1),
    flash: z.string().min(1),
    free: z.string().min(1),
    handling: z.string().min(1),
    total: z.string().min(1),
    savingsLabel: z.string().min(1),
    savings: z.string().includes("{amount}"),
  }),
  confirm: z.string().includes("{total}"),
  placing: z.string().min(1),
  verifying: z.string().min(1),
  backToCart: z.string().min(1),
  footnote: z.string().min(1),
  errors: z.object({
    INVALID_INPUT: z.string().min(1),
    VARIANT_UNAVAILABLE: z.string().min(1),
    INSUFFICIENT_STOCK: z.string().min(1),
    UNKNOWN_DISTRICT: z.string().min(1),
    DELIVERY_METHOD_UNAVAILABLE: z.string().min(1),
    SLIP_REQUIRED: z.string().min(1),
    SLIP_INVALID: z.string().min(1),
    RATE_LIMITED: z.string().min(1),
    BOT_CHECK_FAILED: z.string().min(1),
    SERVER_ERROR: z.string().min(1),
  }),
  success: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    orderId: z.string().min(1),
    total: z.string().min(1),
    payment: z.string().min(1),
    items: z.string().min(1),
    saveNote: z.string().min(1),
    delivery: z.string().min(1),
    flash: z.string().min(1),
    confirm: z.object({
      title: z.string().min(1),
      text: z.string().min(1),
      button: z.string().min(1),
    }),
    verifyNote: z.string().min(1),
    codNote: z.string().includes("{total}"),
    help: z.string().min(1),
    invoice: z.string().min(1),
    track: z.string().min(1),
    continue: z.string().min(1),
    generic: z.string().min(1),
  }),
});

const trackStatusesSchema = z.object({
  pending: z.string().min(1),
  confirmed: z.string().min(1),
  packed: z.string().min(1),
  dispatched: z.string().min(1),
  delivered: z.string().min(1),
  cancelled: z.string().min(1),
  returned: z.string().min(1),
});

export const trackConfigSchema = z.object({
  page: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    text: z.string().min(1),
    description: z.string().min(1),
  }),
  form: z.object({
    title: z.string().min(1),
    code: z.object({ label: z.string().min(1), placeholder: z.string() }),
    phone: z.object({ label: z.string().min(1), placeholder: z.string() }),
    submit: z.string().min(1),
    submitting: z.string().min(1),
    verifying: z.string().min(1),
    hint: z.string().min(1),
  }),
  errors: z.object({
    INVALID_INPUT: z.string().min(1),
    NOT_FOUND: z.string().min(1),
    CHALLENGE_REQUIRED: z.string().min(1),
    RATE_LIMITED: z.string().min(1),
    SERVER_ERROR: z.string().min(1),
  }),
  result: z.object({
    orderId: z.string().min(1),
    placed: z.string().min(1),
    live: z.string().min(1),
    timeline: z.string().min(1),
    details: z.string().min(1),
    payment: z.string().min(1),
    city: z.string().min(1),
    total: z.string().min(1),
    items: z.string().min(1),
    help: z.string().min(1),
    another: z.string().min(1),
    documents: z.string().min(1),
    invoice: z.string().min(1),
    receipt: z.string().min(1),
  }),
  expiredLink: z.string().min(1),
  review: z.object({
    title: z.string().min(1),
    text: z.string().min(1),
    write: z.string().min(1),
    done: z.string().min(1),
    rating: z.string().min(1),
    stars: z.string().includes("{count}"),
    reviewTitle: z.string().min(1),
    reviewTitlePlaceholder: z.string().min(1),
    body: z.string().min(1),
    bodyPlaceholder: z.string().min(1),
    name: z.string().min(1),
    location: z.string().min(1),
    locationPlaceholder: z.string().min(1),
    submit: z.string().min(1),
    submitting: z.string().min(1),
    cancel: z.string().min(1),
    thanks: z.string().min(1),
    errors: z.object({
      INVALID_INPUT: z.string().min(1),
      LINK_EXPIRED: z.string().min(1),
      NOT_REVIEWABLE: z.string().min(1),
      ALREADY_REVIEWED: z.string().min(1),
      RATE_LIMITED: z.string().min(1),
      SERVER_ERROR: z.string().min(1),
    }),
  }),
  statuses: trackStatusesSchema,
  closedNotes: z.object({
    cancelled: z.string().min(1),
    returned: z.string().min(1),
  }),
  deliveryMethods: z.object({
    courier: z.string().includes("{city}"),
    flash: z.string().min(1),
    pickup: z.string().min(1),
  }),
  paymentStatuses: z.object({
    unpaid: z.string().min(1),
    codUnpaid: z.string().min(1),
    awaiting_verification: z.string().min(1),
    paid: z.string().min(1),
    refunded: z.string().min(1),
  }),
});

// Invoice and receipt PDFs (`features/invoices/pdf/`).
export const offersConfigSchema = z.object({
  badge: z.object({
    percent: z.string().includes("{value}"),
    fixed: z.string().includes("{value}"),
  }),
  endsIn: z.string().includes("{time}"),
  shopNow: z.string().min(1),
  close: z.string().min(1),
  productEndsIn: z.string().includes("{offer}").includes("{time}"),
});

export const documentsConfigSchema = z.object({
  titles: z.object({ invoice: z.string().min(1), receipt: z.string().min(1) }),
  number: z.object({ invoice: z.string().min(1), receipt: z.string().min(1) }),
  date: z.string().min(1),
  billedTo: z.string().min(1),
  orderDetails: z.string().min(1),
  orderCode: z.string().min(1),
  orderDate: z.string().min(1),
  deliveredOn: z.string().min(1),
  status: z.string().min(1),
  statuses: z.object({
    pending: z.string().min(1),
    confirmed: z.string().min(1),
    packed: z.string().min(1),
    dispatched: z.string().min(1),
    delivered: z.string().min(1),
    cancelled: z.string().min(1),
    returned: z.string().min(1),
  }),
  payment: z.string().min(1),
  paymentMethod: z.string().min(1),
  paymentStates: z.object({
    paid: z.string().min(1),
    partial: z.string().min(1),
    unpaid: z.string().min(1),
    cod: z.string().min(1),
    refunded: z.string().min(1),
  }),
  qrCaption: z.string().min(1),
  table: z.object({
    index: z.string().min(1),
    item: z.string().min(1),
    quantity: z.string().min(1),
    listPrice: z.string().min(1),
    offerPrice: z.string().min(1),
    amount: z.string().min(1),
  }),
  itemsTotal: z.string().min(1),
  offerDiscount: z.string().min(1),
  subtotal: z.string().min(1),
  delivery: z.string().min(1),
  deliveryMethods: z.object({
    courier: z.string().min(1),
    flash: z.string().min(1),
    pickup: z.string().min(1),
  }),
  free: z.string().min(1),
  flashFee: z.string().min(1),
  handling: z.string().min(1),
  total: z.string().min(1),
  amountPaid: z.string().min(1),
  balanceDue: z.string().min(1),
  payments: z.string().min(1),
  noPayments: z.string().min(1),
  codNote: z.string().includes("{amount}"),
  paidStamp: z.string().min(1),
  receivedInFull: z.string().min(1),
  thanks: z.string().min(1),
  questions: z.string().includes("{whatsapp}").includes("{site}"),
  computerGenerated: z.string().min(1),
  page: z.string().includes("{page}").includes("{pages}"),
});

// Shorthand for the long admin copy objects below.
const s = z.string().min(1);
const countText = z.string().includes("{count}");

const orderStatusLabels = z.object({
  pending: z.string().min(1),
  confirmed: z.string().min(1),
  packed: z.string().min(1),
  dispatched: z.string().min(1),
  delivered: z.string().min(1),
  cancelled: z.string().min(1),
  returned: z.string().min(1),
});

export const adminConfigSchema = z.object({
  title: z.string().min(1),
  login: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    email: z.string().min(1),
    password: z.string().min(1),
    submit: z.string().min(1),
    submitting: z.string().min(1),
    errors: z.object({
      INVALID: z.string().min(1),
      RATE_LIMITED: z.string().min(1),
      SERVER_ERROR: z.string().min(1),
    }),
  }),
  navGroups: z
    .array(
      z.object({
        label: z.string().min(1),
        items: z
          .array(
            z.object({
              label: z.string().min(1),
              href: z.string().startsWith("/admin"),
              icon: z.enum([
                "dashboard",
                "orders",
                "reviews",
                "products",
                "collections",
                "banners",
                "offers",
                "menus",
                "delivery",
                "settings",
                "staff",
                "customers",
              ]),
              area: z
                .enum([
                  "orders",
                  "reviews",
                  "catalog",
                  "customers",
                  "settings",
                  "staff",
                ])
                .optional(),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
  bottomNav: z.object({ home: z.string().min(1), more: z.string().min(1) }),
  menu: z.object({
    open: z.string().min(1),
    close: z.string().min(1),
    collapse: z.string().min(1),
    expand: z.string().min(1),
    account: z.string().min(1),
  }),
  search: z.object({
    placeholder: z.string().min(1),
    pagePlaceholder: z.string().min(1),
    label: z.string().min(1),
    cancel: z.string().min(1),
    help: z.string().min(1),
    quick: z.string().min(1),
    newOrders: z.string().min(1),
    toVerify: z.string().min(1),
    results: z.string().min(1),
    noResults: z.string().includes("{query}"),
    seeAll: z.string().includes("{query}"),
    seeAllShort: z.string().min(1),
    browse: z.string().min(1),
    error: z.string().min(1),
    clear: z.string().min(1),
    keys: z.object({
      move: z.string().min(1),
      open: z.string().min(1),
      close: z.string().min(1),
    }),
  }),
  newOrders: z.string().includes("{count}"),
  newReviews: z.string().includes("{count}"),
  roles: z.object({ admin: z.string().min(1), staff: z.string().min(1) }),
  pagination: z.object({
    previous: z.string().min(1),
    next: z.string().min(1),
    summary: z.string().includes("{total}"), // {from}, {to}, {total}
  }),
  signOut: z.string().min(1),
  viewStore: z.string().min(1),
  dashboard: z.object({
    greetings: z.object({
      morning: z.string().includes("{name}"),
      afternoon: z.string().includes("{name}"),
      evening: z.string().includes("{name}"),
    }),
    text: z.string().min(1),
    stats: z.object({
      pendingOrders: z.string().min(1),
      awaitingPayment: z.string().min(1),
      ordersToday: z.string().min(1),
      pendingReviews: z.string().min(1),
    }),
    actions: z.object({
      pendingOrders: z.string().min(1),
      awaitingPayment: z.string().min(1),
      ordersToday: z.string().min(1),
      pendingReviews: z.string().min(1),
    }),
    attention: z.object({
      title: z.string().min(1),
      viewAll: z.string().min(1),
      empty: z.string().min(1),
      newOrder: z.string().min(1),
      verifyTransfer: z.string().min(1),
      confirm: z.string().min(1),
      confirmAgain: z.string().min(1),
      confirmed: z.string().min(1),
      verify: z.string().min(1),
      slip: z.string().min(1),
      recordPayment: z.string().min(1),
    }),
    recent: z.object({ title: z.string().min(1), empty: z.string().min(1) }),
    topCustomers: z.object({
      title: s,
      text: s,
      month: s,
      allTime: s,
      viewAll: s,
      empty: s,
      orders: z.object({
        one: z.string().includes("{count}"),
        other: z.string().includes("{count}"),
      }),
    }),
    today: z.object({
      title: z.string().min(1),
      revenue: z.string().min(1),
      orders: z.string().min(1),
      pendingPayments: z.string().min(1),
      lowStock: z.string().min(1),
      viewOrders: z.string().min(1),
    }),
  }),
  orders: z.object({
    title: z.string().min(1),
    text: z.string().min(1),
    all: z.string().min(1),
    statuses: orderStatusLabels,
    awaitingPayment: z.string().min(1),
    search: z.object({
      label: z.string().min(1),
      placeholder: z.string().min(1),

      clear: z.string().min(1),
    }),
    columns: z.object({
      order: z.string().min(1),
      customer: z.string().min(1),
      items: z.string().min(1),
      total: z.string().min(1),
      payment: z.string().min(1),
      status: z.string().min(1),
    }),
    itemCount: z.object({
      one: z.string().min(1),
      other: z.string().includes("{count}"),
    }),
    empty: z.string().min(1),
    emptyFiltered: z.string().min(1),
    paymentStatuses: z.object({
      unpaid: z.string().min(1),
      awaiting_verification: z.string().min(1),
      paid: z.string().min(1),
      refunded: z.string().min(1),
    }),
    paymentMethods: z.object({
      cod: z.string().min(1),
      bank_transfer: z.string().min(1),
    }),
    deliveryMethods: z.object({
      courier: z.string().min(1),
      flash: z.string().min(1),
      pickup: z.string().min(1),
    }),
    alerts: z.object({
      pollSeconds: z.int().min(10).max(300),
      label: z.string().min(1),
      view: z.string().min(1),
      dismiss: z.string().min(1),
      more: z.string().includes("{count}"),
      bell: z.string().min(1),
      sound: z.string().min(1),
      soundHint: z.string().min(1),
      notifications: z.string().min(1),
      notificationsHint: z.string().min(1),
      turnOn: z.string().min(1),
      on: z.string().min(1),
      blocked: z.string().min(1),
      unsupported: z.string().min(1),
      note: z.string().min(1),
      notificationTitle: z.string().includes("{code}"),
      notificationBody: z.string().min(1),
      push: z.object({
        label: z.string().min(1),
        hint: z.string().min(1),
        turnOn: z.string().min(1),
        turnOff: z.string().min(1),
        working: z.string().min(1),
        on: z.string().min(1),
        failed: z.string().min(1),
        iosInstall: z.string().min(1),
        signOutNote: z.string().min(1),
      }),
    }),
    detail: z.object({
      back: z.string().min(1),
      placed: z.string().includes("{date}"),
      customer: z.string().min(1),
      whatsappNumber: z.string().min(1),
      delivery: z.string().min(1),
      flashNote: z.string().min(1),
      address: z.string().min(1),
      email: z.string().min(1),
      notes: z.string().min(1),
      items: z.string().min(1),
      qty: z.string().min(1),
      subtotal: z.string().min(1),
      deliveryFee: z.string().min(1),
      handlingFee: z.string().min(1),
      free: z.string().min(1),
      total: z.string().min(1),
      paid: z.string().min(1),
      balance: z.string().min(1),
      timeline: z.string().min(1),
      by: z.string().includes("{name}"),
      payments: z.string().min(1),
      noPayments: z.string().min(1),
      printSlip: z.string().min(1),
      summary: s,
      bar: z.object({
        label: s,
        call: s,
        whatsapp: s,
        status: s,
        payment: s,
        review: s,
      }),
      review: z.object({
        eyebrow: s,
        title: s.includes("{name}"),
        text: s,
        send: s,
        sent: s.includes("{date}"),
        sentBy: s.includes("{date}").includes("{by}"),
        again: s,
        received: s.includes("{name}"),
        viewReviews: s,
      }),
      status: z.object({
        title: z.string().min(1),
        to: z.string().min(1),
        choose: z.string().min(1),
        note: z.string().min(1),
        notePlaceholder: z.string().min(1),
        submit: z.string().min(1),
        closed: z.string().min(1),
        cancelWarning: z.string().min(1),
      }),
      payment: z.object({
        title: z.string().min(1),
        amount: z.string().min(1),
        method: z.string().min(1),
        reference: z.string().min(1),
        referencePlaceholder: z.string().min(1),
        submit: z.string().min(1),
        paidInFull: z.string().min(1),
        viewSlip: z.string().min(1),
        slipTitle: z.string().min(1),
        slipText: z.string().includes("{orderCode}"),
        openSlip: z.string().min(1),
        downloadSlip: z.string().min(1),
        slipError: z.string().min(1),
        noSlip: z.string().min(1),
        cancelled: z.string().min(1),
      }),
      whatsapp: z.object({
        title: z.string().min(1),
        chat: z.string().min(1),
        invoice: z.string().min(1),
        receipt: z.string().min(1),
        hint: z.string().min(1),
      }),
      documents: z.object({
        invoice: z.string().min(1),
        receipt: z.string().min(1),
      }),
      errors: z.object({
        INVALID_INPUT: z.string().min(1),
        ORDER_NOT_FOUND: z.string().min(1),
        STATUS_CHANGED: z.string().min(1),
        INVALID_TRANSITION: z.string().min(1),
        ORDER_CANCELLED: z.string().min(1),
        AMOUNT_EXCEEDS_BALANCE: z.string().min(1),
        SERVER_ERROR: z.string().min(1),
      }),
    }),
    slip: z.object({
      title: s,
      print: s,
      paperSize: s,
      printHint: s.includes("{size}"),
      printList: s,
      more: s.includes("{lines}").includes("{pieces}"),
      listTitle: s,
      listFor: s,
      index: s,
      total: s,
      date: s,
      backToSlip: s,
      fit: z.object({ tooLongA6: s, switchToA5: s, tooLong: s }),
      loading: z.object({ preparing: s, failed: s, reload: s, printWait: s }),
      deliverTo: s,
      whatsapp: s,
      from: s,
      note: s,
      items: s.includes("{lines}").includes("{pieces}"),
      lines: z.object({ one: s, other: s.includes("{count}") }),
      itemsLabel: s,
      pieces: z.object({ one: s, other: s.includes("{count}") }),
      item: s,
      size: s,
      sku: s,
      qty: s,
      packed: s,
      packedBy: s,
      checkedBy: s,
      qrCaption: s,
      money: z.object({
        cod: z.object({ title: s, label: s }),
        paid: z.object({ title: s, label: s }),
        bankPending: z.object({ title: s, label: s }),
        cancelled: z.object({ title: s, label: s }),
      }),
      flash: z.object({ title: s, label: s }),
      warnings: z.object({ bankPending: s, cancelled: s }),
      thanks: s,
      questions: s.includes("{whatsapp}").includes("{site}"),
    }),
  }),
  products: z.object({
    title: s,
    text: s,
    add: s,
    search: z.object({ label: s, placeholder: s }),
    all: s,
    active: s,
    archived: s,
    featured: s,
    columns: z.object({ product: s, price: s, stock: s, status: s }),
    sizes: z.object({ one: s, other: z.string().includes("{count}") }),
    soldOut: s,
    lowStock: s,
    inStock: z.string().includes("{count}"),
    noPrice: s,
    empty: s,
    emptyFiltered: s,
    form: z.object({
      newTitle: s,
      back: s,
      viewInStore: s,
      save: s,
      create: s,
      saving: s,
      saved: s,
      unsaved: s,
      basics: s,
      name: s,
      slug: s,
      slugHint: z.string().includes("{url}"),
      shortDescription: s,
      shortDescriptionHint: s,
      description: s,
      sizes: s,
      sizesHint: s,
      variant: z.object({
        label: s,
        labelPlaceholder: s,
        sku: s,
        price: s,
        compareAt: s,
        compareAtHint: s,
        stock: s,
        active: s,
        add: s,
        remove: s,
        moveUp: s,
        moveDown: s,
      }),
      organise: s,
      isActive: s,
      isActiveHint: s,
      isFeatured: s,
      isFeaturedHint: s,
      productType: s,
      productTypeHint: s,
      gender: s,
      genderNone: s,
      genders: z.object({ men: s, women: s, unisex: s }),
      collections: s,
      hiddenCollection: s,
      occasions: s,
      occasionLabels: z.object({
        everyday: s,
        office: s,
        party: s,
        wedding: s,
        "date-night": s,
        festive: s,
      }),
      scent: s,
      notes: s,
      notesHint: s,
      notePick: s,
      noteNew: s,
      noteCreate: s,
      noteTier: s,
      noteNoTier: s,
      noteRemove: s,
      tiers: z.object({ top: s, heart: s, base: s }),
      concentration: s,
      concentrationPlaceholder: s,
      longevity: s,
      longevityPlaceholder: s,
      projection: s,
      sweetness: s,
      freshness: s,
      levelNone: s,
      seasons: s,
      seasonLabels: z.object({ spring: s, summer: s, autumn: s, winter: s }),
      scentStory: s,
      scentStoryHint: s,
    }),
    images: z.object({
      title: s,
      hint: s,
      saveFirst: s,
      upload: s,
      uploading: s,
      alt: s,
      moveUp: s,
      moveDown: s,
      remove: s,
      confirmRemove: s,
      empty: s,
    }),
    delete: z.object({ button: s, confirm: s, inUse: s }),
    errors: z.object({
      INVALID_INPUT: s,
      PRODUCT_NOT_FOUND: s,
      SLUG_TAKEN: s,
      SKU_TAKEN: s,
      STOCK_CONFLICT: s,
      PRODUCT_IN_USE: s,
      IMAGE_INVALID: s,
      IMAGE_LIMIT: s,
      SERVER_ERROR: s,
    }),
  }),
  collections: z.object({
    title: s,
    text: s,
    add: s,
    active: s,
    hidden: s,
    products: z.object({
      zero: s,
      one: s,
      other: z.string().includes("{count}"),
    }),
    moveUp: s,
    moveDown: s,
    empty: s,
    form: z.object({
      newTitle: s,
      back: s,
      viewInStore: s,
      save: s,
      create: s,
      saving: s,
      saved: s,
      unsaved: s,
      details: s,
      name: s,
      slug: s,
      slugHint: z.string().includes("{url}"),
      description: s,
      descriptionHint: s,
      isActive: s,
      isActiveHint: s,
    }),
    image: z.object({
      title: s,
      hint: s,
      saveFirst: s,
      upload: s,
      replace: s,
      uploading: s,
      remove: s,
      confirmRemove: s,
      empty: s,
    }),
    productList: z.object({ title: s, hint: s, empty: s, archived: s }),
    delete: z.object({ button: s, confirm: s }),
    errors: z.object({
      INVALID_INPUT: s,
      COLLECTION_NOT_FOUND: s,
      SLUG_TAKEN: s,
      IMAGE_INVALID: s,
      SERVER_ERROR: s,
    }),
  }),
  banners: z.object({
    title: s,
    text: s,
    add: s,
    statuses: z.object({ live: s, scheduled: s, ended: s, off: s }),
    showing: s,
    from: z.string().includes("{date}"),
    until: z.string().includes("{date}"),
    endedOn: z.string().includes("{date}"),
    moveUp: s,
    moveDown: s,
    empty: s,
    form: z.object({
      newTitle: s,
      back: s,
      save: s,
      create: s,
      saving: s,
      saved: s,
      unsaved: s,
      artwork: s,
      artworkHint: s,
      desktop: s,
      desktopHint: s,
      mobile: s,
      mobileHint: s,
      choose: s,
      change: s,
      removeMobile: s,
      confirmRemoveMobile: s,
      details: s,
      title: s,
      titleHint: s,
      alt: s,
      altHint: s,
      ctaHref: s,
      ctaHrefHint: s,
      schedule: s,
      scheduleHint: s,
      isActive: s,
      isActiveHint: s,
      startsAt: s,
      endsAt: s,
      uploadFailed: s,
    }),
    delete: z.object({ button: s, confirm: s }),
    errors: z.object({
      INVALID_INPUT: s,
      BANNER_NOT_FOUND: s,
      IMAGE_REQUIRED: s,
      IMAGE_INVALID: s,
      SERVER_ERROR: s,
    }),
  }),
  offers: z.object({
    title: s,
    text: s,
    add: s,
    statuses: z.object({ live: s, scheduled: s, ended: s, off: s }),
    inBar: s,
    scopes: z.object({
      all: s,
      collections: z.object({ one: countText, other: countText }),
      products: z.object({ one: countText, other: countText }),
    }),
    from: z.string().includes("{date}"),
    until: z.string().includes("{date}"),
    endedOn: z.string().includes("{date}"),
    moveUp: s,
    moveDown: s,
    empty: s,
    form: z.object({
      newTitle: s,
      back: s,
      save: s,
      create: s,
      saving: s,
      saved: s,
      unsaved: s,
      details: s,
      title: s,
      titleHint: s,
      slug: s,
      slugHint: z.string().includes("{url}"),
      discount: s,
      discountHint: s,
      discountType: s,
      discountTypes: z.object({ percent: s, fixed: s }),
      percentValue: s,
      fixedValue: s,
      fixedTooLarge: z.string().includes("{price}"),
      example: z.string().includes("{from}").includes("{to}"),
      scope: s,
      scopeHint: s,
      scopeType: s,
      scopeTypes: z.object({ all: s, collections: s, products: s }),
      collections: s,
      hiddenCollection: s,
      products: s,
      searchProducts: s,
      archivedProduct: s,
      noProducts: s,
      picked: z.object({ one: countText, other: countText }),
      covers: z.object({ none: s, one: countText, other: countText }),
      schedule: s,
      scheduleHint: s,
      isActive: s,
      isActiveHint: s,
      startsAt: s,
      endsAt: s,
      showInBar: s,
      showInBarHint: s,
    }),
    delete: z.object({ button: s, confirm: s }),
    errors: z.object({
      INVALID_INPUT: s,
      OFFER_NOT_FOUND: s,
      SLUG_TAKEN: s,
      EMPTY_SCOPE: s,
      DISCOUNT_TOO_LARGE: s,
      SERVER_ERROR: s,
    }),
  }),
  customers: z.object({
    title: s,
    text: s,
    search: z.object({ label: s, placeholder: s, clear: s }),
    sort: z.object({
      label: s,
      options: z.object({ spend: s, orders: s, recent: s, name: s }),
    }),
    tags: z.object({ label: s, all: s }),
    export: s,
    columns: z.object({ customer: s, orders: s, spend: s, lastOrder: s }),
    ordersOf: z.string().includes("{delivered}").includes("{all}"),
    orderCount: z.object({
      one: z.string().includes("{count}"),
      other: z.string().includes("{count}"),
    }),
    empty: s,
    emptyFiltered: s,
    detail: z.object({
      back: s,
      stats: z.object({ spend: s, delivered: s, open: s, average: s }),
      since: z.string().includes("{date}"),
      lastOrder: z.string().includes("{date}"),
      contact: s,
      phone: s,
      whatsapp: s,
      email: s,
      address: s,
      chat: s,
      chatMessage: z.string().includes("{name}"),
      orders: s,
      noOrders: s,
    }),
    notes: z.object({
      title: s,
      text: s,
      notes: s,
      notesPlaceholder: s,
      tags: s,
      tagsPlaceholder: s,
      addTag: s,
      removeTag: s,
      suggestions: s,
      suggested: z
        .array(z.string().regex(/^[a-z0-9][a-z0-9 &-]{0,23}$/))
        .readonly(),
      save: s,
      changed: z.string().includes("{date}").includes("{name}"),
      changedNoName: z.string().includes("{date}"),
      neverChanged: s,
    }),
    errors: z.object({
      INVALID_INPUT: s,
      CUSTOMER_NOT_FOUND: s,
      SERVER_ERROR: s,
    }),
  }),
  menus: z.object({
    title: s,
    text: s,
    usingDefaults: s,
    nav: z.object({
      title: s,
      text: s,
      badge: s,
      badgePlaceholder: s,
      add: s,
      empty: s,
    }),
    groups: z.object({
      title: s,
      text: s,
      column: s,
      columnTitle: s,
      columnTitlePlaceholder: s,
      viewAll: s,
      viewAllHint: s,
      addLink: s,
      add: s,
      remove: s,
      empty: s,
    }),
    featured: z.object({
      title: s,
      text: s,
      enabled: s,
      enabledHint: s,
      eyebrow: s,
      eyebrowPlaceholder: s,
      heading: s,
      headingPlaceholder: s,
      body: s,
      bodyPlaceholder: s,
      button: s,
    }),
    link: z.object({
      kind: s,
      kinds: z.object({ collection: s, path: s }),
      collection: s,
      choose: s,
      hidden: s,
      hiddenNote: s,
      path: s,
      pathPlaceholder: s,
      label: s,
      buttonLabel: s,
      labelFromCollection: s,
    }),
    paths: z.array(z.object({ label: s, href })).readonly(),
    moveUp: s,
    moveDown: s,
    remove: s,
    reset: z.object({ button: s, confirm: s }),
    save: s,
    errors: z.object({
      INVALID_INPUT: s,
      UNKNOWN_COLLECTION: s,
      SERVER_ERROR: s,
    }),
  }),
  delivery: z.object({
    title: s,
    text: s,
    free: z.object({
      title: s,
      text: s,
      enabled: s,
      enabledHint: s,
      threshold: s,
      thresholdHint: s,
      types: s,
    }),
    flash: z.object({
      title: s,
      text: s,
      enabled: s,
      enabledHint: s,
      hours: s,
      hoursPlaceholder: s,
      pickupArea: s,
      pickupAreaPlaceholder: s,
      pickupAreaHint: s,
      districtsOn: z.object({
        one: z.string().includes("{count}"),
        other: z.string().includes("{count}"),
      }),
      noDistricts: s,
    }),
    handling: z.object({
      title: s,
      text: s,
      enabled: s,
      enabledHint: s,
      fee: s,
      feeHint: s,
    }),
    pickup: z.object({ title: s, text: s, badge: s }),
    zones: s,
    zonesHint: s,
    district: s,
    fee: s,
    estimatedDays: s,
    estimatedDaysPlaceholder: s,
    isActive: s,
    flashColumn: s,
    activeCount: z.string().includes("{on}").includes("{total}"),
    save: s,
  }),
  settings: z.object({
    title: s,
    text: s,
    changed: z.string().includes("{date}").includes("{name}"),
    changedNoName: z.string().includes("{date}"),
    neverChanged: s,
    saving: s,
    saved: s,
    unsaved: s,
    bank: z.object({
      title: s,
      text: s,
      bankName: s,
      accountName: s,
      accountNumber: s,
      branch: s,
      save: s,
    }),
    errors: z.object({
      INVALID_INPUT: s,
      ZONE_NOT_FOUND: s,
      NO_ACTIVE_ZONE: s,
      SERVER_ERROR: s,
    }),
  }),
  reviews: z.object({
    title: z.string().min(1),
    text: z.string().min(1),
    statuses: z.object({
      pending: z.string().min(1),
      approved: z.string().min(1),
      rejected: z.string().min(1),
    }),
    empty: z.object({
      pending: z.string().min(1),
      approved: z.string().min(1),
      rejected: z.string().min(1),
    }),
    verified: z.string().min(1),
    order: z.string().min(1),
    stars: z.string().includes("{count}"),
    // {name}, {date}
    moderated: z.string().includes("{name}"),
    approve: z.string().min(1),
    reject: z.string().min(1),
    unpublish: z.string().min(1),
    delete: z.string().min(1),
    confirmDelete: z.string().min(1),
    add: z.string().min(1),
    edit: z.string().min(1),
    shopReview: z.string().min(1),
    sources: z.object({ website: s, whatsapp: s }),
    voiceNote: s,
    screenshot: s,
    errors: z.object({
      INVALID_INPUT: z.string().min(1),
      NOT_FOUND: z.string().min(1),
      SERVER_ERROR: z.string().min(1),
    }),
    form: z.object({
      newTitle: s,
      editTitle: s,
      back: s,
      about: s,
      aboutHint: s,
      product: s,
      shopOption: s,
      archived: s,
      customerName: s,
      customerNameHint: s,
      location: s,
      locationPlaceholder: s,
      rating: s,
      body: s,
      bodyHint: s,
      receivedOn: s,
      proof: s,
      proofHint: s,
      orderCode: s,
      orderCodeHint: s,
      screenshot: s,
      screenshotHint: s,
      choose: s,
      change: s,
      remove: s,
      consent: s,
      consentHint: s,
      save: s,
      create: s,
      saving: s,
      saved: s,
      unsaved: s,
      errors: z.object({
        INVALID_INPUT: s,
        NOT_FOUND: s,
        ORDER_NOT_FOUND: s,
        ORDER_NOT_DELIVERED: s,
        PRODUCT_NOT_IN_ORDER: s,
        ALREADY_REVIEWED: s,
        CONSENT_REQUIRED: s,
        IMAGE_INVALID: s,
        SERVER_ERROR: s,
      }),
    }),
  }),
  staff: z.object({
    title: s,
    text: s,
    add: s,
    you: s,
    inactive: s,
    locked: s,
    lastLogin: z.string().includes("{date}"),
    neverSignedIn: s,
    empty: s,
    form: z.object({
      newTitle: s,
      back: s,
      details: s,
      name: s,
      email: s,
      emailHint: s,
      role: s,
      roleHints: z.object({ staff: s, admin: s }),
      isActive: s,
      isActiveHint: s,
      selfHint: s,
      password: s,
      confirm: s,
      passwordHint: s,
      passwordText: s,
      save: s,
      create: s,
      saving: s,
      saved: s,
      unsaved: s,
    }),
    password: z.object({
      title: s,
      text: s,
      selfText: s,
      selfLink: s,
      changed: z.string().includes("{date}"),
      save: s,
      saved: s,
    }),
    signIn: z.object({
      title: s,
      created: s,
      lastLogin: s,
      never: s,
      lockedText: z.string().includes("{date}"),
      unlock: s,
    }),
    errors: z.object({
      INVALID_INPUT: s,
      NOT_FOUND: s,
      EMAIL_TAKEN: s,
      SELF_CHANGE: s,
      LAST_ADMIN: s,
      SERVER_ERROR: s,
    }),
  }),
  notFound: z.object({ title: s, heading: s, text: s, back: s }),
  error: z.object({ heading: s, text: s, retry: s, back: s }),
  account: z.object({
    title: s,
    text: s,
    details: s,
    name: s,
    email: s,
    role: s,
    password: z.object({
      title: s,
      text: s,
      current: s,
      new: s,
      newHint: s,
      confirm: s,
      changed: z.string().includes("{date}"),
      save: s,
      saving: s,
    }),
    errors: z.object({
      INVALID_INPUT: s,
      WRONG_PASSWORD: s,
      RATE_LIMITED: s,
      SERVER_ERROR: s,
    }),
  }),
});

export type SiteConfig = z.infer<typeof siteConfigSchema>;
export type CommerceConfig = z.infer<typeof commerceConfigSchema>;
export type WhatsappConfig = z.infer<typeof whatsappConfigSchema>;
export type NavigationConfig = z.infer<typeof navigationConfigSchema>;
export type SeoConfig = z.infer<typeof seoConfigSchema>;
export type ErrorsConfig = z.infer<typeof errorsConfigSchema>;
export type ComingSoonConfig = z.infer<typeof comingSoonConfigSchema>;
export type FeaturesConfig = z.infer<typeof featuresConfigSchema>;
export type HomeConfig = z.infer<typeof homeConfigSchema>;
export type ShopConfig = z.infer<typeof shopConfigSchema>;
export type SearchConfig = z.infer<typeof searchConfigSchema>;
export type CollectionsConfig = z.infer<typeof collectionsConfigSchema>;
export type ProductConfig = z.infer<typeof productConfigSchema>;
export type CheckoutConfig = z.infer<typeof checkoutConfigSchema>;
export type TrackConfig = z.infer<typeof trackConfigSchema>;
export type ReviewsConfig = z.infer<typeof reviewsConfigSchema>;
export type OffersConfig = z.infer<typeof offersConfigSchema>;
export type DocumentsConfig = z.infer<typeof documentsConfigSchema>;
export type AdminConfig = z.infer<typeof adminConfigSchema>;
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;
export type ProductType = z.infer<typeof productTypeSchema>;
export type DeliveryMethod = z.infer<typeof deliveryMethodSchema>;

const legalSection = z.object({
  id: z.string().regex(/^[a-z-]+$/),
  title: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).readonly(),
  list: z.array(z.string().min(1)).readonly().optional(),
  /** Shown after the list. */
  note: z.string().min(1).optional(),
});

const legalPage = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  intro: z.string().min(1),
  sections: z.array(legalSection).min(1).readonly(),
});

export const legalConfigSchema = z.object({
  // A "TODO" here blocks the production build until the client approves.
  review: z.string().optional(),
  updated: z.iso.date(),
  eyebrow: z.string().min(1),
  updatedLabel: z.string().min(1),
  contents: z.string().min(1),
  terms: legalPage,
  privacy: legalPage,
});

export type LegalConfig = z.infer<typeof legalConfigSchema>;

// Footer help pages (/delivery-returns, /faq, /about).
const infoLink = z.object({ label: z.string().min(1), href });

const infoSection = z.object({
  id: z.string().regex(/^[a-z-]+$/),
  title: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).min(1).readonly(),
  link: infoLink.optional(),
});

const infoHighlight = z.object({
  title: z.string().min(1),
  text: z.string().min(1),
});

export const infoConfigSchema = z.object({
  eyebrow: z.string().min(1),
  whatsappCta: z.object({
    title: z.string().min(1),
    text: z.string().min(1),
    button: z.string().min(1),
    message: z.string().min(1),
  }),
  delivery: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    intro: z.string().min(1),
    highlights: z.object({
      courier: infoHighlight,
      free: infoHighlight.extend({
        title: z.string().includes("{amount}"),
        text: z.string().includes("{types}"),
      }),
      flash: infoHighlight,
    }),
    fees: z.object({
      title: z.string().min(1),
      text: z.string().min(1),
      district: z.string().min(1),
      fee: z.string().min(1),
      time: z.string().min(1),
      flash: z.string().min(1),
      free: z.string().min(1),
      flashYes: z.string().min(1),
      flashNo: z.string().min(1),
    }),
    sections: z.array(infoSection).min(1).readonly(),
  }),
  faq: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    intro: z.string().min(1),
    topics: z.string().min(1),
    groups: z
      .array(
        z.object({
          id: z.string().regex(/^[a-z-]+$/),
          title: z.string().min(1),
          items: z
            .array(
              z.object({
                q: z.string().min(1),
                a: z.string().min(1),
                link: infoLink.optional(),
              }),
            )
            .min(1)
            .readonly(),
        }),
      )
      .min(1)
      .readonly(),
  }),
  about: z.object({
    title: z.string().min(1),
    eyebrow: z.string().min(1),
    description: z.string().min(1),
    heading: z.string().min(1),
    intro: z.string().min(1),
    values: z
      .array(
        z.object({
          icon: z.enum(["drop", "clock", "cash", "truck"]),
          title: z.string().min(1),
          text: z.string().min(1),
        }),
      )
      .min(1)
      .readonly(),
    sections: z.array(infoSection).min(1).readonly(),
    links: z.array(infoLink).readonly(),
  }),
});

export type InfoConfig = z.infer<typeof infoConfigSchema>;

// --- Placeholder detection -------------------------------------------------

/**
 * Dummy values that pass format checks but must not ship: the spec's sample
 * number and the mock bank details used before the client supplied real ones.
 */
const KNOWN_PLACEHOLDER_VALUES = new Set([
  "94767760000",
  "+94767760000",
  "Sample Bank PLC",
  "0000 0000 0000",
]);

const PLACEHOLDER_PATTERN = /TODO|\*{3,}/;

/** Returns the dotted paths of every string that still holds a placeholder. */
export function findPlaceholders(value: unknown, path = ""): string[] {
  if (typeof value === "string") {
    return PLACEHOLDER_PATTERN.test(value) ||
      KNOWN_PLACEHOLDER_VALUES.has(value)
      ? [path]
      : [];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, i) => findPlaceholders(item, `${path}[${i}]`));
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, v]) =>
      findPlaceholders(v, path ? `${path}.${key}` : key),
    );
  }
  return [];
}

type ConfigBundle = {
  site: unknown;
  commerce: unknown;
  whatsapp: unknown;
  navigation: unknown;
  seo: unknown;
  features: unknown;
  home: unknown;
  shop: unknown;
  search: unknown;
  collections: unknown;
  product: unknown;
  checkout: unknown;
  track: unknown;
  reviews: unknown;
  offers: unknown;
  errors: unknown;
  comingSoon: unknown;
  documents: unknown;
  admin: unknown;
  legal: unknown;
  info: unknown;
};

const schemas = {
  site: siteConfigSchema,
  commerce: commerceConfigSchema,
  whatsapp: whatsappConfigSchema,
  navigation: navigationConfigSchema,
  seo: seoConfigSchema,
  features: featuresConfigSchema,
  home: homeConfigSchema,
  shop: shopConfigSchema,
  search: searchConfigSchema,
  collections: collectionsConfigSchema,
  product: productConfigSchema,
  checkout: checkoutConfigSchema,
  track: trackConfigSchema,
  reviews: reviewsConfigSchema,
  offers: offersConfigSchema,
  errors: errorsConfigSchema,
  comingSoon: comingSoonConfigSchema,
  documents: documentsConfigSchema,
  admin: adminConfigSchema,
  legal: legalConfigSchema,
  info: infoConfigSchema,
} as const;

/**
 * Validates every config. Returns a list of human-readable problems (empty
 * when everything is fine). With `strict`, placeholders and missing launch
 * values (bank details, WhatsApp number, mock values) are problems too.
 */
export function validateConfig(
  configs: ConfigBundle,
  { strict }: { strict: boolean },
): string[] {
  const problems: string[] = [];

  for (const key of Object.keys(schemas) as (keyof typeof schemas)[]) {
    const result = schemas[key].safeParse(configs[key]);
    if (!result.success) {
      for (const issue of result.error.issues) {
        problems.push(`${key}.${issue.path.join(".")}: ${issue.message}`);
      }
    }
  }

  if (strict) {
    for (const key of Object.keys(schemas) as (keyof typeof schemas)[]) {
      for (const path of findPlaceholders(configs[key])) {
        problems.push(
          `${key}.${path}: placeholder value must be replaced before launch`,
        );
      }
    }

    const commerce = commerceConfigSchema.safeParse(configs.commerce);
    if (
      commerce.success &&
      commerce.data.paymentMethods.includes("bank_transfer")
    ) {
      for (const [field, value] of Object.entries(commerce.data.bankTransfer)) {
        if (!value)
          problems.push(
            `commerce.bankTransfer.${field}: required for bank transfer`,
          );
      }
    }
  }

  return problems;
}
