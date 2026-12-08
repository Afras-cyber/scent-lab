import { Poppins } from "next/font/google";

// The admin panel's headings, numbers and order codes (docs/admin_designs).
// In its own module: next/font preloads every font a module declares on each
// page that imports it, so keeping this in lib/fonts.ts made the storefront
// download Poppins too.
export const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});
