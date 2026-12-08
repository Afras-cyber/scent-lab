import type { MetadataRoute } from "next";

import { siteConfig } from "@/config";

// "Add to home screen" details. The icons are app/icon.png and apple-icon.png.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteConfig.legalName,
    short_name: siteConfig.name,
    description: siteConfig.description,
    start_url: "/",
    display: "standalone",
    theme_color: siteConfig.brand.themeColor,
    background_color: siteConfig.brand.backgroundColor,
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
