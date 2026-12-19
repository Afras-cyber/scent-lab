import type { MetadataRoute } from "next";

import { adminConfig, siteConfig } from "@/config";

// The admin panel as its own Home Screen app ("AYAD Admin"), separate from
// the shop's manifest. iPhones allow Web Push only from such an app, so
// staff add it to get new-order alerts. Public: it holds no data.
export function GET() {
  const manifest: MetadataRoute.Manifest = {
    id: "/admin",
    name: `${siteConfig.name} ${adminConfig.title}`,
    short_name: `${siteConfig.name} ${adminConfig.title}`,
    start_url: "/admin",
    // Not "/admin/": the dashboard is "/admin", which must open inside the app.
    scope: "/admin",
    display: "standalone",
    theme_color: siteConfig.brand.themeColor,
    background_color: siteConfig.brand.themeColor,
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
  return Response.json(manifest, {
    headers: { "Content-Type": "application/manifest+json" },
  });
}
