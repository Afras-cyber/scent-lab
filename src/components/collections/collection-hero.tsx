import { Droplet, Tag, Truck } from "lucide-react";

import { collectionsConfig } from "@/config";
import type { CollectionStats } from "@/features/catalog/filter";
import type { CatalogCollection } from "@/features/catalog/types";
import { formatLKR } from "@/lib/format";

import { collectionCountLabel } from "./collection-href";

// The initial and rings fade in slowly once, like a reveal.
const REVEAL = "motion-safe:animate-[fade-in_1400ms_var(--ease-brand)_both]";

/**
 * Dark green banner at the top of a collection page, in the style of the
 * flagship collection card: a large gold initial and rings stand in for a
 * photo, beside the pill label, serif name, description and facts.
 */
export function CollectionHero({
  collection,
  stats,
}: {
  collection: CatalogCollection;
  stats: CollectionStats | undefined;
}) {
  const facts = [
    stats && {
      icon: Droplet,
      label: collectionCountLabel(collection.slug, stats.count),
    },
    stats && { icon: Tag, label: `From ${formatLKR(stats.minPrice)}` },
    { icon: Truck, label: "Islandwide Delivery" },
  ].filter((fact) => !!fact);

  return (
    <section className="relative overflow-hidden rounded-[20px] bg-brand-gradient text-brand-foreground">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -right-16 -bottom-16 size-72 rounded-full bg-gold/20 blur-3xl lg:size-[420px]" />
        <div
          className={`absolute -right-20 -bottom-20 size-56 rounded-full border border-gold/25 lg:-right-24 lg:-bottom-28 lg:size-96 ${REVEAL}`}
        />
        <div
          className={`absolute -right-8 -bottom-8 size-36 rounded-full border border-gold/15 lg:-right-10 lg:-bottom-14 lg:size-64 ${REVEAL}`}
        />
        <span
          className={`absolute right-5 -bottom-3 font-serif text-[140px] leading-none text-gold/15 lg:right-14 lg:-bottom-10 lg:text-[260px] ${REVEAL}`}
        >
          {collection.name.charAt(0)}
        </span>
      </div>
      <div className="relative flex flex-col items-start gap-3 p-6 lg:gap-4 lg:px-14 lg:py-12">
        <span className="rounded-full border border-gold/30 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-gold uppercase">
          {collectionsConfig.detail.eyebrow}
        </span>
        <h1 className="text-[30px] leading-tight font-semibold text-brand-foreground lg:text-[52px]">
          {collection.name}
        </h1>
        {collection.description && (
          <p className="max-w-xl text-[15px] text-brand-foreground/80 lg:text-lg">
            {collection.description}
          </p>
        )}
        <span aria-hidden className="h-px w-12 bg-gold" />
        <ul className="flex flex-wrap gap-2">
          {facts.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-medium backdrop-blur-sm lg:h-9 lg:px-4 lg:text-sm"
            >
              <Icon className="size-3.5 text-gold lg:size-4" aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Same footprint as the hero while the collection loads. */
export function CollectionHeroSkeleton() {
  return (
    <div
      className="h-[278px] animate-pulse rounded-[20px] bg-brand-gradient lg:mt-[29px] lg:h-[316px]"
      role="status"
      aria-label="Loading collection"
    />
  );
}
