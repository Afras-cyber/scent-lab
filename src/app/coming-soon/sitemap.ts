import type { MetadataRoute } from "next";

import { siteConfig } from "@/config";

// Served as /sitemap.xml on coming soon hosts (src/proxy.ts): the home page
// is the only page open before launch.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: siteConfig.url, changeFrequency: "weekly", priority: 1 }];
}
