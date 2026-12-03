import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { CollectionForm } from "@/components/admin/collections/collection-form";
import { adminConfig } from "@/config";
import { EMPTY_COLLECTION } from "@/features/collections/schemas";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.collections;

export const metadata: Metadata = { title: copy.form.newTitle };

export default function NewCollectionPage() {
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
        <h1 className="text-3xl font-semibold lg:text-4xl">
          {copy.form.newTitle}
        </h1>
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Suspense
          fallback={
            <div className="h-80 animate-pulse rounded-[20px] bg-muted" />
          }
        >
          <NewCollectionForm />
        </Suspense>
        <p className="rounded-[20px] border border-dashed bg-card p-6 text-sm text-muted-foreground max-xl:order-first">
          {copy.image.saveFirst}
        </p>
      </div>
    </div>
  );
}

async function NewCollectionForm() {
  await requireAdmin("catalog");
  return <CollectionForm defaultValues={EMPTY_COLLECTION} />;
}
