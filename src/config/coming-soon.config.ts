import type { ComingSoonConfig } from "./schema";

// The pre-launch page that hosts in COMING_SOON_HOSTS show (src/proxy.ts).
export const comingSoonConfig = {
  title: "AYAD SCENT LAB — Opening January 2027",
  description:
    "Authentic Arabic-inspired perfumes and attars, delivered islandwide in Sri Lanka. Our online store opens in January 2027.",
  eyebrow: "Season's Greetings",
  heading: "Something beautiful is arriving this New Year",
  text: "Our online store opens in January 2027 — authentic perfumes & attars, delivered islandwide.",
  launch: "Opening January 2027",
  whatsapp: "Chat with us on WhatsApp",
  whatsappMessage:
    "Hello AYAD, I saw your website is opening soon. Can I order now?",
  instagram: "Follow on Instagram",
  footer: "Merry Christmas & a Happy New Year 2027",
} as const satisfies ComingSoonConfig;
