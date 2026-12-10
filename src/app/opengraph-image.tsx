import { seoConfig, siteConfig } from "@/config";
import { brandCard, ogCardSize } from "@/lib/og-card";

// The share preview for every page without its own image (product and
// collection pages use their photo). Built at build time.
export const alt = seoConfig.ogImage.alt;
export const size = ogCardSize;
export const contentType = "image/png";

export default function OpengraphImage() {
  return brandCard({
    headline: siteConfig.tagline,
    line: seoConfig.ogImage.line,
  });
}
