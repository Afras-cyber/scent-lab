import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/common/breadcrumbs";
import { TrackOrder } from "@/components/track/track-order";
import { trackConfig } from "@/config";

const { page } = trackConfig;

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: "/track-order" },
};

// Static shell; the lookup runs in the browser against /api/track.
export default function TrackOrderPage() {
  return (
    <div className="container-page flex flex-col gap-6 pt-4 pb-16 lg:gap-10 lg:pt-6 lg:pb-24">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: page.title }]}
      />
      <header className="mx-auto flex max-w-xl flex-col items-center gap-3 text-center">
        <span className="rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-secondary-foreground uppercase">
          {page.eyebrow}
        </span>
        <h1 className="text-3xl font-semibold md:text-4xl lg:text-[44px] lg:leading-tight">
          {page.title}
        </h1>
        <p className="text-sm text-muted-foreground lg:text-base">
          {page.text}
        </p>
      </header>
      <TrackOrder />
    </div>
  );
}
