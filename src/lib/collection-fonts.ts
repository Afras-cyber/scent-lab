import { Mogra } from "next/font/google";

// Collection names on /collections. In its own module, imported only by the
// /collections grid: next/font preloads every font a module declares on each
// page that imports it, and the home page shares the card components.
export const mogra = Mogra({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});
