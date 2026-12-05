import { ImageResponse } from "next/og";

import { seoConfig, siteConfig } from "@/config";

// The share preview for every page without its own image (product pages use
// their photo). Built at build time in the brand colours.
export const alt = seoConfig.ogImage.alt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 36,
        background: "linear-gradient(135deg, #081B1A 0%, #243533 100%)",
        color: "#F6F4EE",
      }}
    >
      <div
        style={{
          fontSize: 132,
          fontWeight: 600,
          letterSpacing: "0.42em",
          // Letter spacing trails the last letter; pad the left to centre.
          paddingLeft: "0.42em",
        }}
      >
        {siteConfig.brand.logoText}
      </div>
      <div style={{ width: 120, height: 3, background: "#BDA23D" }} />
      <div style={{ fontSize: 40, color: "#BDA23D" }}>{siteConfig.tagline}</div>
      <div
        style={{
          fontSize: 26,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "rgba(246, 244, 238, 0.7)",
        }}
      >
        {seoConfig.ogImage.line}
      </div>
    </div>,
    size,
  );
}
