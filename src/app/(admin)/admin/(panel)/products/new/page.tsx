import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ProductForm } from "@/components/admin/products/product-form";
import { adminConfig } from "@/config";
import { getProductFormOptions } from "@/features/products/admin-queries";
import { EMPTY_PRODUCT } from "@/features/products/schemas";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.products;

export const metadata: Metadata = { title: copy.form.newTitle };

export default function NewProductPage() {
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
        <h1 className="text-3xl font-semibold lg:text-4xl">
          {copy.form.newTitle}
        </h1>
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Suspense
          fallback={
            <div className="h-[600px] animate-pulse rounded-[20px] bg-muted" />
          }
        >
          <NewProductForm />
        </Suspense>
        <p className="rounded-[20px] border border-dashed bg-card p-6 text-sm text-muted-foreground max-xl:order-first">
          {copy.images.saveFirst}
        </p>
      </div>
    </div>
  );
}

async function NewProductForm() {
  await requireAdmin("catalog");
  const options = await getProductFormOptions();
  return <ProductForm defaultValues={EMPTY_PRODUCT} options={options} />;
}
