import type { Metadata } from "next";
import { Suspense } from "react";

import { SiteJsonLd } from "@/components/common/site-json-ld";
import { BudgetTiles } from "@/components/home/budget-tiles";
import { CollectionBento } from "@/components/home/collection-bento";
import { FeaturedCollection } from "@/components/home/featured-collection";
import { Hero } from "@/components/home/hero";
import { Newsletter } from "@/components/home/newsletter";
import { OrderSteps } from "@/components/home/order-steps";
import { PromoRow } from "@/components/home/promo-row";
import { Reviews } from "@/components/home/reviews";
import { TrackOrderCard } from "@/components/home/track-order-card";
import { Trending } from "@/components/home/trending";
import { WhyAyad } from "@/components/home/why-ayad";
import { seoConfig, siteConfig } from "@/config";
import { openGraph } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  // The home page carries the brand line itself, not "… · AYAD".
  title: { absolute: seoConfig.defaultTitle },
  description: siteConfig.description,
  alternates: { canonical: "/" },
  openGraph: openGraph({
    url: "/",
    title: seoConfig.defaultTitle,
    description: siteConfig.description,
  }),
};

/** Placeholder while a catalog section streams in. */
function SectionFallback({ className }: { className?: string }) {
  return (
    <div className={cn("container-page py-12 lg:py-[72px]", className)}>
      <div className="h-80 animate-pulse rounded-[20px] bg-muted lg:h-[420px]" />
    </div>
  );
}

// Sections from the "AYAD Home" Figma frames, top to bottom. Catalog sections
// read cached Supabase data; the rest are static copy from homeConfig.
export default function HomePage() {
  return (
    <>
      <SiteJsonLd />
      <Suspense
        fallback={
          <div className="aspect-[390/172] animate-pulse bg-muted md:aspect-[1440/548]" />
        }
      >
        <Hero />
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <CollectionBento />
      </Suspense>
      <Suspense fallback={<SectionFallback className="bg-card" />}>
        <Trending />
        <PromoRow />
      </Suspense>
      <BudgetTiles />
      <Suspense fallback={<SectionFallback className="bg-card" />}>
        <FeaturedCollection />
      </Suspense>
      <WhyAyad />
      <OrderSteps />
      <TrackOrderCard />
      <Suspense fallback={<SectionFallback />}>
        <Reviews />
      </Suspense>
      <Newsletter />
    </>
  );
}
