import { ArrowLeft, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { CollectionForm } from "@/components/admin/collections/collection-form";
import { CollectionImage } from "@/components/admin/collections/collection-image";
import { DeleteCollectionButton } from "@/components/admin/collections/delete-collection-button";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import {
  getAdminCollection,
  type AdminCollection,
} from "@/features/collections/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.collections;

export const metadata: Metadata = { title: copy.title };

export default function EditCollectionPage({
  params,
}: PageProps<"/admin/collections/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-6">
          <div className="h-10 w-72 animate-pulse rounded-full bg-muted" />
          <div className="h-96 animate-pulse rounded-[20px] bg-muted" />
        </div>
      }
    >
      <EditCollection params={params} />
    </Suspense>
  );
}

async function EditCollection({
  params,
}: {
  params: PageProps<"/admin/collections/[id]">["params"];
}) {
  await requireAdmin("catalog");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const collection = await getAdminCollection(id.data);
  if (!collection) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          href="/admin/collections"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-heading"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {copy.form.back}
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold lg:text-4xl">
              {collection.values.name}
            </h1>
            {!collection.values.isActive && (
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                {copy.hidden}
              </span>
            )}
          </div>
          {collection.values.isActive && (
            <Button asChild variant="outline">
              <Link
                href={`/collections/${collection.values.slug}`}
                target="_blank"
              >
                <ExternalLink aria-hidden />
                {copy.form.viewInStore}
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* The image comes first on phones; Delete always comes last. */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:grid-rows-[auto_1fr]">
        <div className="flex flex-col gap-6 xl:row-span-2">
          <CollectionForm
            collectionId={collection.id}
            defaultValues={collection.values}
          />
          <CollectionProducts products={collection.products} />
        </div>
        <div className="max-xl:order-first">
          <CollectionImage
            collectionId={collection.id}
            image={collection.image}
          />
        </div>
        <DeleteCollectionButton collectionId={collection.id} />
      </div>
    </div>
  );
}

function CollectionProducts({
  products,
}: {
  products: AdminCollection["products"];
}) {
  return (
    <section className="flex flex-col gap-4 rounded-[20px] border bg-card p-5 lg:p-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-serif text-lg font-semibold text-heading">
          {copy.productList.title}
        </h2>
        <p className="text-sm text-muted-foreground">{copy.productList.hint}</p>
      </div>
      {products.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {copy.productList.empty}
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {products.map((p) => (
            <li key={p.id}>
              <Link
                href={`/admin/products/${p.id}`}
                className="inline-flex h-9 items-center gap-2 rounded-full border bg-card px-4 text-sm text-heading transition-colors hover:border-gold/60"
              >
                {p.name}
                {!p.isActive && (
                  <span className="text-xs text-muted-foreground">
                    · {copy.productList.archived}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
