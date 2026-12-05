import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/admin/page-header";
import { BannersList } from "@/components/admin/banners/banners-list";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { listAdminBanners } from "@/features/banners/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.banners;

export const metadata: Metadata = { title: copy.title };

export default function AdminBannersPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={copy.title}
        text={copy.text}
        actions={
          <Button asChild variant="gold">
            <Link href="/admin/banners/new">
              <Plus aria-hidden />
              {copy.add}
            </Link>
          </Button>
        }
      />
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-[20px] bg-muted" />
        }
      >
        <Banners />
      </Suspense>
    </div>
  );
}

async function Banners() {
  await requireAdmin("catalog");
  const rows = await listAdminBanners();
  if (rows.length === 0) {
    return (
      <p className="rounded-[20px] border border-dashed bg-card px-6 py-12 text-center text-muted-foreground">
        {copy.empty}
      </p>
    );
  }
  return <BannersList rows={rows} />;
}
