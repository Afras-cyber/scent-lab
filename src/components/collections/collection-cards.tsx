import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { collectionsConfig, homeConfig } from "@/config";
import type { CollectionStats } from "@/features/catalog/filter";
import type { CatalogCollection } from "@/features/catalog/types";
import { formatLKR } from "@/lib/format";
import { cn } from "@/lib/utils";

import { collectionCountLabel, collectionHref } from "./collection-href";

/**
 * `bento`: the home page's large desktop cards. `compact`: phone sizing at
 * every width, a little larger on desktop, for the /collections grid.
 */
export type CollectionCardSize = "bento" | "compact";

type CardProps = {
  collection: CatalogCollection;
  stats: CollectionStats | undefined;
  size: CollectionCardSize;
  headingLevel: "h2" | "h3";
  /** Extra classes for the collection name, e.g. a display font. */
  nameClassName?: string;
  className?: string;
};

const shortName = (name: string) => name.replace(/ Collection$/, "");

/**
 * Compact cards: the name, with a gold shimmer that sweeps across the letters
 * and an underline that grows on hover. The sweep ends on the plain colour,
 * so the name stays readable.
 */
function CompactName({
  name,
  dark,
  className,
}: {
  name: string;
  dark: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative inline-block pb-1 transition-transform duration-500 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0",
        className,
      )}
    >
      <span
        className={cn(
          "bg-[length:250%_100%] bg-clip-text bg-[position:100%_0] text-transparent transition-[background-position] duration-700 ease-out group-hover:bg-[position:0%_0] motion-reduce:bg-none motion-reduce:transition-none",
          dark
            ? "bg-[linear-gradient(90deg,var(--brand-foreground)_40%,var(--gold)_50%,var(--brand-foreground)_60%)] motion-reduce:text-brand-foreground"
            : "bg-[linear-gradient(90deg,var(--heading)_40%,var(--gold)_50%,var(--heading)_60%)] motion-reduce:text-heading motion-reduce:group-hover:text-gold-ink",
        )}
      >
        {name}
      </span>
      <span
        aria-hidden
        className="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 rounded-full bg-gold transition-transform duration-500 group-hover:scale-x-100 motion-reduce:transition-none"
      />
    </span>
  );
}

// Gold glow that follows the mouse (`--mx` / `--my` from SpotlightGrid).
const SPOTLIGHT =
  "pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100";

/**
 * Dark gradient card for the first collection. A large gold initial stands
 * in for a photo. Bento: 2 rows tall on desktop.
 */
export function FlagshipCard({
  collection,
  stats,
  size,
  headingLevel: Heading,
  nameClassName,
  className,
}: CardProps) {
  const bento = size === "bento";
  return (
    <Link
      href={collectionHref(collection.slug)}
      data-spotlight
      className={cn(
        "group relative flex flex-col gap-2 overflow-hidden rounded-[20px] bg-brand-gradient p-4 text-brand-foreground shadow-sm transition-[box-shadow,translate] duration-300 hover:-translate-y-1 hover:shadow-xl motion-reduce:hover:translate-y-0",
        bento ? "lg:row-span-2 lg:gap-4 lg:p-9" : "lg:p-6",
        className,
      )}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -right-16 -bottom-16 size-72 rounded-full bg-gold/20 blur-3xl transition-colors duration-500 group-hover:bg-gold/30" />
        {bento && (
          <>
            <div className="absolute -right-24 -bottom-24 size-80 rounded-full border border-gold/25 transition-transform duration-700 group-hover:scale-110 motion-reduce:transition-none max-lg:hidden" />
            <div className="absolute -right-10 -bottom-10 size-56 rounded-full border border-gold/15 transition-transform duration-700 group-hover:scale-125 motion-reduce:transition-none max-lg:hidden" />
          </>
        )}
        <span
          className={cn(
            "absolute right-6 bottom-0 origin-bottom font-serif text-[96px] leading-none text-gold/15 transition-[scale,translate,color] duration-700 group-hover:-translate-y-2 group-hover:scale-105 group-hover:text-gold/25 motion-reduce:transition-none",
            bento
              ? "lg:right-10 lg:-bottom-6 lg:text-[260px]"
              : "lg:-bottom-3 lg:text-[140px]",
          )}
        >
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

      <span
        className={cn(
          "relative self-start rounded-full border border-gold/30 bg-white/10 px-2 py-0.5 text-[8px] font-semibold tracking-[0.1em] text-gold uppercase",
          bento
            ? "lg:px-3 lg:py-1 lg:text-[11px] lg:tracking-[0.12em]"
            : "lg:text-[10px]",
        )}
      >
        {homeConfig.collections.flagshipEyebrow}
      </span>
      <Heading
        className={cn(
          "relative leading-snug text-brand-foreground",
          bento
            ? "text-base lg:text-4xl"
            : "text-lg leading-tight lg:text-[22px]",
        )}
      >
        {bento ? (
          collection.name
        ) : (
          <CompactName name={collection.name} dark className={nameClassName} />
        )}
      </Heading>
      {collection.description && (
        <p
          className={cn(
            "relative text-brand-foreground/80 max-lg:hidden",
            bento ? "max-w-xs" : "line-clamp-2 text-sm",
          )}
        >
          {collection.description}
        </p>
      )}
      {bento && (
        <span
          aria-hidden
          className="relative h-px w-12 bg-gold transition-[width] duration-500 group-hover:w-20 max-lg:hidden"
        />
      )}
      {stats && (
        <p
          className={cn(
            "relative text-xs text-brand-foreground/70",
            bento && "lg:text-sm",
          )}
        >
          {collectionCountLabel(collection.slug, stats.count)}
          <span className="max-lg:hidden">
            {" "}
            · From {formatLKR(stats.minPrice)}
          </span>
        </p>
      )}
      <span
        className={cn(
          "relative mt-auto inline-flex items-center gap-2 self-start pt-2 text-xs font-semibold text-gold",
          bento
            ? "lg:h-11 lg:rounded-full lg:bg-white lg:px-5 lg:text-sm lg:text-brand-deep lg:transition-colors lg:group-hover:bg-white/90"
            : "lg:text-sm",
        )}
      >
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
export function CollectionCard({
  collection,
  stats,
  index,
  size,
  headingLevel: Heading,
  nameClassName,
  className,
}: CardProps & { index: number }) {
  const bento = size === "bento";
  return (
    <Link
      href={collectionHref(collection.slug)}
      data-spotlight
      className={cn(
        "group relative flex flex-col gap-1.5 overflow-hidden rounded-[20px] border border-transparent bg-card bg-[radial-gradient(circle_at_top_right,var(--secondary),transparent_60%)] p-4 shadow-sm transition-[border-color,box-shadow,translate] duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-lg motion-reduce:hover:translate-y-0",
        bento ? "lg:gap-2 lg:p-7" : "lg:p-5",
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
        className={cn(
          "absolute top-0 left-4 h-0.5 w-10 rounded-b-full bg-gold transition-[width] duration-500 group-hover:w-20",
          bento ? "lg:left-7" : "lg:left-5",
        )}
      />
      <div className="relative mb-1 flex items-start justify-between gap-2">
        <span
          className={cn(
            "font-serif text-2xl leading-none text-gold transition-[letter-spacing] duration-500 group-hover:tracking-wider",
            bento && "lg:text-3xl",
          )}
        >
          {String(index).padStart(2, "0")}
        </span>
        <span
          className={cn(
            "inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-heading transition-colors group-hover:bg-primary group-hover:text-primary-foreground",
            bento && "lg:size-10",
          )}
        >
          <ArrowRight
            className="size-4 transition-transform duration-300 group-hover:-rotate-45"
            aria-hidden
          />
          <span className="sr-only">
            {collectionsConfig.index.exploreLabel} {collection.name}
          </span>
        </span>
      </div>
      <Heading
        className={cn(
          "relative leading-snug",
          bento
            ? "text-base lg:text-2xl"
            : "text-lg leading-tight lg:text-[22px]",
        )}
      >
        {bento ? (
          collection.name
        ) : (
          <CompactName
            name={collection.name}
            dark={false}
            className={nameClassName}
          />
        )}
      </Heading>
      {collection.description && (
        <p className="relative line-clamp-2 text-sm text-muted-foreground max-lg:hidden">
          {collection.description}
        </p>
      )}
      {stats && (
        <p
          className={cn(
            "relative mt-auto pt-1 text-xs text-muted-foreground",
            bento && "lg:pt-2 lg:text-sm",
          )}
        >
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
