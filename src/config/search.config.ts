import type { SearchConfig } from "./schema";

// Search popup and /search page copy (labels from the Figma "Search popup"
// exports). Results, counts and notes come from the catalog.
export const searchConfig = {
  placeholder: {
    desktop: "Search perfumes, brands, scent notes…",
    mobile: "Search Lattafa, Rasasi, oud…",
  },
  // Perfume rows in the popup; "See all" opens /search with the rest.
  maxProducts: 4,

  labels: {
    recent: "Recent searches",
    popular: "Popular searches",
    quickLinks: "Quick links",
    perfumes: "Perfumes",
    collections: "Collections",
    notes: "Scent notes",
    browse: "Browse the shop",
    seeAll: "See all {count} results",
  },

  popularSearches: [
    { label: "Lattafa", query: "lattafa" },
    { label: "Hawas", query: "hawas" },
    { label: "Decants", href: "/collections/decants" },
    { label: "Under Rs 3,000", href: "/shop?maxPrice=3000" },
    { label: "Vanilla", query: "vanilla" },
  ],

  quickLinks: [
    {
      label: "For Him",
      href: "/shop?gender=men",
      filters: { gender: ["men"] },
    },
    {
      label: "For Her",
      href: "/shop?gender=women",
      filters: { gender: ["women"] },
    },
    {
      label: "Decants",
      href: "/collections/decants",
      filters: { collection: ["decants"] },
      unit: { one: "decant", other: "decants" },
    },
    {
      label: "Woody & Oud",
      href: "/collections/woody-and-oud",
      filters: { collection: ["woody-and-oud"] },
    },
  ],

  noResults: {
    title: "Nothing found for “{query}”",
    text: "Check the spelling, or try a scent note like oud, amber or musk.",
    suggestions: [
      { label: "Oud", query: "oud" },
      { label: "Amber", query: "amber" },
      { label: "Musk", query: "musk" },
      { label: "Decants", href: "/collections/decants" },
      { label: "Full bottles", href: "/collections/full-bottles" },
    ],
    whatsappLabel: "Ask us on WhatsApp",
  },

  page: {
    title: "Search",
    description: "Search AYAD perfumes, decants, collections and notes.",
    eyebrow: "Search",
    resultsTitle: "Results for “{query}”",
    emptyTitle: "What are you looking for?",
    emptyText:
      "Search by perfume name, scent note or collection, or start from a popular search.",
    // Label of the default sort on /search (relevance instead of featured).
    bestMatchLabel: "Best match",
    // Products under the empty and no-results states.
    popularEyebrow: "Popular right now",
    popularTitle: "Customer favourites",
  },
} as const satisfies SearchConfig;
