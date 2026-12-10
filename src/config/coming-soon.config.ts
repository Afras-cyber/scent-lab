import type { ComingSoonConfig } from "./schema";

// The pre-launch page that hosts in COMING_SOON_HOSTS show (src/proxy.ts)
// until `launchAt`, when the gate opens the full shop by itself.
export const comingSoonConfig = {
  // Sri Lanka time; the countdown runs to it and src/proxy.ts stops showing
  // this page from then on.
  launchAt: "2026-12-23T10:00:00+05:30",
  // Search result title and description: brand, what it sells, where, when.
  title: "AYAD SCENT LAB: Perfumes & Attars in Sri Lanka, Opening 23 December",
  description:
    "Authentic Arabic-inspired perfumes, oud and attars, delivered islandwide in Sri Lanka. Our online store opens on 23 December 2026 with 15% off. Chat with us on WhatsApp.",
  eyebrow: "Season's Greetings",
  heading: "Something beautiful is arriving this Christmas",
  text: "Our online store opens on 23 December — authentic Arabic perfumes & attars, delivered islandwide across Sri Lanka.",
  launch: "Wednesday 23 December 2026 · 10:00\u00a0AM",
  countdown: {
    label: "Time until launch",
    units: {
      days: "Days",
      hours: "Hours",
      minutes: "Minutes",
      seconds: "Seconds",
    },
    live: "We're open!",
    liveCta: "Shop now",
  },
  whatsapp: "Chat with us on WhatsApp",
  whatsappMessage:
    "Hello AYAD, I saw your website is opening on 23 December. Can I order now?",
  instagram: "Follow on Instagram",
  footer: "Merry Christmas & a Happy New Year 2027",
} as const satisfies ComingSoonConfig;
