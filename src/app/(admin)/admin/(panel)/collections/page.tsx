import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { CollectionsList } from "@/components/admin/collections/collections-list";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { listAdminCollections } from "@/features/collections/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.collections;

export const metadata: Metadata = { title: copy.title };

export default function AdminCollectionsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold lg:text-4xl">{copy.title}</h1>
          <p className="max-w-2xl text-muted-foreground">{copy.text}</p>
        </div>
        <Button asChild variant="gold">
          <Link href="/admin/collections/new">
            <Plus aria-hidden />
            {copy.add}
          </Link>
        </Button>
      </div>
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-[20px] bg-muted" />
        }
      >
        <Collections />
      </Suspense>
    </div>
  );
}

async function Collections() {
  await requireAdmin("catalog");
  const rows = await listAdminCollections();
  if (rows.length === 0) {
    return (
      <p className="rounded-[20px] border border-dashed bg-card px-6 py-12 text-center text-muted-foreground">
        {copy.empty}
      </p>
    );
  }
  return <CollectionsList rows={rows} />;
}
