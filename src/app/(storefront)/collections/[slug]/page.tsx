import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import {
  CollectionHero,
  CollectionHeroSkeleton,
} from "@/components/collections/collection-hero";
import { collectionHref } from "@/components/collections/collection-href";
import { CollectionJsonLd } from "@/components/collections/collection-json-ld";
import { CollectionPills } from "@/components/collections/collection-pills";
import { Breadcrumbs } from "@/components/common/breadcrumbs";
import { ShopResults } from "@/components/shop/shop-results";
import { ShopSkeleton } from "@/components/shop/shop-skeleton";
import type { ListingScope } from "@/components/shop/shop-href";
import { collectionsConfig, siteConfig } from "@/config";
import { collectionStats } from "@/features/catalog/filter";
import {
  getCatalog,
  getCollectionBySlug,
  listCollections,
} from "@/features/catalog/queries";
import { collectionDescription } from "@/features/catalog/seo";
import type {
  CatalogCollection,
  ProductCardData,
} from "@/features/catalog/types";
import { openGraph } from "@/lib/seo";
import { fillMessage } from "@/lib/whatsapp/link";

export async function generateStaticParams() {
  const collections = await listCollections();
  return collections.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [collection, catalog] = await Promise.all([
    getCollectionBySlug(slug),
    getCatalog(),
  ]);
  if (!collection) return {};
  const description = describeCollection(collection, catalog);
  // The collection's own image, else its first product's photo, else the
  // brand card (openGraph() adds it).
  const image =
    collection.image ??
    catalog.find((p) => p.collectionSlugs.includes(slug))?.image.src;
  return {
    title: collection.name,
    description,
    alternates: { canonical: collectionHref(slug) },
    openGraph: openGraph({
      url: collectionHref(slug),
      title: `${collection.name} · ${siteConfig.name}`,
      description,
      ...(image ? { images: [{ url: image, alt: collection.name }] } : {}),
    }),
  };
}

function describeCollection(
  collection: CatalogCollection,
  catalog: ProductCardData[],
) {
  return collectionDescription(
    collection.name,
    collection.description,
    collectionStats(catalog).get(collection.slug),
  );
}

export default function CollectionPage({
  params,
  searchParams,
}: PageProps<"/collections/[slug]">) {
  return (
    <div className="container-page flex flex-col gap-5 pt-4 pb-16 lg:gap-8 lg:pt-6 lg:pb-24">
      <Suspense
        fallback={
          <>
            <CollectionHeroSkeleton />
            <ShopSkeleton heading={null} />
          </>
        }
      >
        <CollectionContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

type Props = Pick<PageProps<"/collections/[slug]">, "params" | "searchParams">;

// The hero comes from the cached catalog, so known slugs are in the static
// shell; the filtered listing renders per request in its own Suspense.
async function CollectionContent({ params, searchParams }: Props) {
  const { slug } = await params;
  const [collection, collections, catalog] = await Promise.all([
    getCollectionBySlug(slug),
    listCollections(),
    getCatalog(),
  ]);
  if (!collection) notFound();

  const scope: ListingScope = {
    path: collectionHref(slug),
    locked: { collection: [slug] },
    hideType: true,
  };
  const heading = (
    <h2 className="text-2xl leading-tight font-semibold lg:text-[32px]">
      {fillMessage(collectionsConfig.detail.listingTitle, {
        name: collection.name,
      })}
    </h2>
  );

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: collectionsConfig.index.eyebrow, href: "/collections" },
          { label: collection.name },
        ]}
        className="max-lg:hidden"
      />
      <CollectionJsonLd
        collection={collection}
        products={catalog.filter((p) => p.collectionSlugs.includes(slug))}
        description={describeCollection(collection, catalog)}
      />
      <CollectionHero
        collection={collection}
        stats={collectionStats(catalog).get(slug)}
      />
      <Suspense fallback={<ShopSkeleton heading={heading} />}>
        <ShopResults
          searchParams={searchParams}
          scope={scope}
          heading={heading}
          pills={<CollectionPills collections={collections} current={slug} />}
        />
      </Suspense>
    </>
  );
}
