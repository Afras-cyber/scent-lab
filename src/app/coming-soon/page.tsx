import type { Metadata } from "next";

import { SiteJsonLd } from "@/components/common/site-json-ld";
import { ComingSoon } from "@/components/coming-soon/coming-soon";
import { comingSoonConfig } from "@/config";
import { openGraph } from "@/lib/seo";

// Shown in place of the home page on hosts in COMING_SOON_HOSTS (src/proxy.ts).
// Its share card is ./opengraph-image.jpg, the launch banner (hence `ownImage`).
export const metadata: Metadata = {
  title: { absolute: comingSoonConfig.title },
  description: comingSoonConfig.description,
  alternates: { canonical: "/" },
  openGraph: openGraph(
    {
      title: comingSoonConfig.title,
      description: comingSoonConfig.description,
      url: "/",
    },
    { ownImage: true },
  ),
};

export default function ComingSoonPage() {
  return (
    <>
      <SiteJsonLd search={false} />
      <ComingSoon />
    </>
  );
}
