import { ArrowLeft, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { DeleteProductButton } from "@/components/admin/products/delete-product-button";
import { ProductEditor } from "@/components/admin/products/product-editor";
import { ProductImages } from "@/components/admin/products/product-images";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import {
  getAdminProduct,
  getProductFormOptions,
} from "@/features/products/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.products;

export const metadata: Metadata = { title: copy.title };

export default function EditProductPage({
  params,
}: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-6">
          <div className="h-10 w-72 animate-pulse rounded-full bg-muted" />
          <div className="h-[600px] animate-pulse rounded-[20px] bg-muted" />
        </div>
      }
    >
      <EditProduct params={params} />
    </Suspense>
  );
}

async function EditProduct({
  params,
}: {
  params: PageProps<"/admin/products/[id]">["params"];
}) {
  await requireAdmin("catalog");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const [product, options] = await Promise.all([
    getAdminProduct(id.data),
    getProductFormOptions(),
  ]);
  if (!product) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          href="/admin/products"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-heading"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {copy.form.back}
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold lg:text-4xl">
              {product.values.name}
            </h1>
            {!product.values.isActive && (
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                {copy.archived}
              </span>
            )}
          </div>
          {product.values.isActive && (
            <Button asChild variant="outline">
              <Link href={`/product/${product.values.slug}`} target="_blank">
                <ExternalLink aria-hidden />
                {copy.form.viewInStore}
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Photos come first on phones; Delete always comes last. */}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:grid-rows-[auto_1fr]">
        <div className="xl:row-span-2">
          <ProductEditor
            productId={product.id}
            version={product.version}
            values={product.values}
            options={options}
          />
        </div>
        <div className="max-xl:order-first">
          <ProductImages productId={product.id} images={product.images} />
        </div>
        <DeleteProductButton productId={product.id} />
      </div>
    </div>
  );
}
