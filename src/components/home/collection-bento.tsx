import { ArrowRight } from "lucide-react";
import Link from "next/link";

import {
  SectionHeading,
  SectionLink,
} from "@/components/common/section-heading";
import {
  collectionCountLabel,
  collectionHref,
} from "@/components/collections/collection-href";
import { collectionsConfig, homeConfig } from "@/config";
import { collectionStats } from "@/features/catalog/filter";
import type { CollectionStats } from "@/features/catalog/filter";
import { getCatalog, listCollections } from "@/features/catalog/queries";
import type { CatalogCollection } from "@/features/catalog/types";
import { formatLKR } from "@/lib/format";
import { cn } from "@/lib/utils";

import { SpotlightGrid } from "./spotlight-grid";

type CardProps = {
  collection: CatalogCollection;
  stats: CollectionStats | undefined;
  className?: string;
};

const shortName = (name: string) => name.replace(/ Collection$/, "");

// Gold glow that follows the mouse (`--mx` / `--my` from SpotlightGrid).
const SPOTLIGHT =
  "pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100";

/**
 * Dark gradient card for the first collection: 2 rows tall on desktop, the
 * first tile of the 2×2 on phones. A large gold initial stands in for a photo.
 */
function FlagshipCard({ collection, stats }: CardProps) {
  return (
    <Link
      href={collectionHref(collection.slug)}
      data-spotlight
      className="group relative flex flex-col gap-2 overflow-hidden rounded-[20px] bg-brand-gradient p-4 text-brand-foreground shadow-sm transition-[box-shadow,translate] duration-300 hover:-translate-y-1 hover:shadow-xl motion-reduce:hover:translate-y-0 lg:row-span-2 lg:gap-4 lg:p-9"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -right-16 -bottom-16 size-72 rounded-full bg-gold/20 blur-3xl transition-colors duration-500 group-hover:bg-gold/30" />
        <div className="absolute -right-24 -bottom-24 size-80 rounded-full border border-gold/25 transition-transform duration-700 group-hover:scale-110 motion-reduce:transition-none max-lg:hidden" />
        <div className="absolute -right-10 -bottom-10 size-56 rounded-full border border-gold/15 transition-transform duration-700 group-hover:scale-125 motion-reduce:transition-none max-lg:hidden" />
        <span className="absolute right-6 bottom-0 origin-bottom font-serif text-[96px] leading-none text-gold/15 transition-[scale,translate,color] duration-700 group-hover:-translate-y-2 group-hover:scale-105 group-hover:text-gold/25 motion-reduce:transition-none lg:right-10 lg:-bottom-6 lg:text-[260px]">
          {collection.name.charAt(0)}
        </span>
      </div>
      <span
        aria-hidden
        className={cn(
          SPOTLIGHT,
          "bg-[radial-gradient(320px_circle_at_var(--mx,50%)_var(--my,50%),rgb(189_162_61/0.18),transparent_70%)]",
        )}
      />

      <span className="relative self-start rounded-full border border-gold/30 bg-white/10 px-2 py-0.5 text-[8px] font-semibold tracking-[0.1em] text-gold uppercase lg:px-3 lg:py-1 lg:text-[11px] lg:tracking-[0.12em]">
        {homeConfig.collections.flagshipEyebrow}
      </span>
      <h3 className="relative text-base leading-snug text-brand-foreground lg:text-4xl">
        {collection.name}
      </h3>
      {collection.description && (
        <p className="relative max-w-xs text-brand-foreground/80 max-lg:hidden">
          {collection.description}
        </p>
      )}
      <span
        aria-hidden
        className="relative h-px w-12 bg-gold transition-[width] duration-500 group-hover:w-20 max-lg:hidden"
      />
      {stats && (
        <p className="relative text-xs text-brand-foreground/70 lg:text-sm">
          {collectionCountLabel(collection.slug, stats.count)}
          <span className="max-lg:hidden">
            {" "}
            · From {formatLKR(stats.minPrice)}
          </span>
        </p>
      )}
      <span className="relative mt-auto inline-flex items-center gap-2 self-start pt-2 text-xs font-semibold text-gold lg:h-11 lg:rounded-full lg:bg-white lg:px-5 lg:text-sm lg:text-brand-deep lg:transition-colors lg:group-hover:bg-white/90">
        <span>
          {collectionsConfig.index.exploreLabel}
          <span className="max-lg:hidden"> {shortName(collection.name)}</span>
        </span>
        <ArrowRight
          className="size-4 transition-transform group-hover:translate-x-1"
          aria-hidden
        />
      </span>
    </Link>
  );
}

/** White card: gold number, name, description and count, with an arrow. */
function CollectionCard({
  collection,
  stats,
  index,
  className,
}: CardProps & { index: number }) {
  return (
    <Link
      href={collectionHref(collection.slug)}
      data-spotlight
      className={cn(
        "group relative flex flex-col gap-1.5 overflow-hidden rounded-[20px] border border-transparent bg-card bg-[radial-gradient(circle_at_top_right,var(--secondary),transparent_60%)] p-4 shadow-sm transition-[border-color,box-shadow,translate] duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-lg motion-reduce:hover:translate-y-0 lg:gap-2 lg:p-7",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          SPOTLIGHT,
          "bg-[radial-gradient(260px_circle_at_var(--mx,50%)_var(--my,50%),rgb(189_162_61/0.12),transparent_70%)]",
        )}
      />
      <span
        aria-hidden
        className="absolute top-0 left-4 h-0.5 w-10 rounded-b-full bg-gold transition-[width] duration-500 group-hover:w-20 lg:left-7"
      />
      <div className="relative mb-1 flex items-start justify-between gap-2">
        <span className="font-serif text-2xl leading-none text-gold transition-[letter-spacing] duration-500 group-hover:tracking-wider lg:text-3xl">
          {String(index).padStart(2, "0")}
        </span>
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-heading transition-colors group-hover:bg-primary group-hover:text-primary-foreground lg:size-10">
          <ArrowRight
            className="size-4 transition-transform duration-300 group-hover:-rotate-45"
            aria-hidden
          />
          <span className="sr-only">
            {collectionsConfig.index.exploreLabel} {collection.name}
          </span>
        </span>
      </div>
      <h3 className="relative text-base leading-snug lg:text-2xl">
        {collection.name}
      </h3>
      {collection.description && (
        <p className="relative line-clamp-2 text-sm text-muted-foreground max-lg:hidden">
          {collection.description}
        </p>
      )}
      {stats && (
        <p className="relative mt-auto pt-1 text-xs text-muted-foreground lg:pt-2 lg:text-sm">
          {collectionCountLabel(collection.slug, stats.count)}
          <span className="max-lg:hidden">
            {" "}
            · From {formatLKR(stats.minPrice)}
          </span>
        </p>
      )}
    </Link>
  );
}

/**
 * "Find Your Signature Scent". Desktop: the first collection as a large dark
 * card beside four white cards. Mobile: a 2×2 grid of the first four.
 */
export async function CollectionBento() {
  const [collections, catalog] = await Promise.all([
    listCollections(),
    getCatalog(),
  ]);
  const [flagship, ...rest] = collections;
  if (!flagship) return null;
  const stats = collectionStats(catalog);
  const { eyebrow, title, viewAll } = homeConfig.collections;

  return (
    <section className="py-12 lg:py-[72px]">
      <div className="container-page flex flex-col gap-6 lg:gap-8">
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          action={
            <SectionLink href={viewAll.href} className="max-lg:hidden">
              {viewAll.label}
            </SectionLink>
          }
        />
        <SpotlightGrid className="grid auto-rows-fr grid-cols-2 gap-3 lg:grid-cols-3 lg:grid-rows-2 lg:gap-6">
          <FlagshipCard
            collection={flagship}
            stats={stats.get(flagship.slug)}
          />
          {rest.slice(0, 4).map((c, i) => (
            <CollectionCard
              key={c.id}
              collection={c}
              stats={stats.get(c.slug)}
              index={i + 2}
              className={cn(i === 3 && "max-lg:hidden")}
            />
          ))}
        </SpotlightGrid>
        <SectionLink href={viewAll.href} className="self-center lg:hidden">
          {viewAll.label}
        </SectionLink>
      </div>
    </section>
  );
}
