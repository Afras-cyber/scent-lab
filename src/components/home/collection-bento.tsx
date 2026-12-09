import {
  SectionHeading,
  SectionLink,
} from "@/components/common/section-heading";
import {
  CollectionCard,
  FlagshipCard,
} from "@/components/collections/collection-cards";
import { homeConfig } from "@/config";
import { collectionStats } from "@/features/catalog/filter";
import { getCatalog, listCollections } from "@/features/catalog/queries";
import { cn } from "@/lib/utils";

import { SpotlightGrid } from "./spotlight-grid";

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
            size="bento"
            headingLevel="h3"
          />
          {rest.slice(0, 4).map((c, i) => (
            <CollectionCard
              key={c.id}
              collection={c}
              stats={stats.get(c.slug)}
              index={i + 2}
              size="bento"
              headingLevel="h3"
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
