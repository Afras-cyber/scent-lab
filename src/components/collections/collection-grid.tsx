import { SpotlightGrid } from "@/components/home/spotlight-grid";
import type { CollectionStats } from "@/features/catalog/filter";
import type { CatalogCollection } from "@/features/catalog/types";
import { mogra } from "@/lib/collection-fonts";

import { CollectionCard, FlagshipCard } from "./collection-cards";

/**
 * Every collection as compact cards in the home page's style: the first as
 * the dark flagship, then numbered white cards. 2 per row on phones, up to 4
 * on desktop.
 */
export function CollectionGrid({
  collections,
  stats,
}: {
  collections: CatalogCollection[];
  stats: Map<string, CollectionStats>;
}) {
  const [flagship, ...rest] = collections;
  if (!flagship) return null;
  return (
    <SpotlightGrid className="grid auto-rows-fr grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-4">
      <FlagshipCard
        collection={flagship}
        stats={stats.get(flagship.slug)}
        size="compact"
        headingLevel="h2"
        nameClassName={mogra.className}
      />
      {rest.map((c, i) => (
        <CollectionCard
          key={c.id}
          collection={c}
          stats={stats.get(c.slug)}
          index={i + 2}
          size="compact"
          headingLevel="h2"
          nameClassName={mogra.className}
        />
      ))}
    </SpotlightGrid>
  );
}
