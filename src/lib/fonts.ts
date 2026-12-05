import { Inter, Playfair_Display, Poppins } from "next/font/google";

// Headings and product names: Playfair Display. UI and body text: Inter.
// Both match the Figma exports. The admin panel uses Poppins for headings,
// numbers and order codes (docs/admin_designs); only its layout loads it.

export const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-playfair",
  display: "swap",
});

export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});
