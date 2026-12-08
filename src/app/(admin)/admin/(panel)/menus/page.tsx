import type { Metadata } from "next";
import { Suspense } from "react";

import { MenusForm } from "@/components/admin/menus/menus-form";
import { PageHeader } from "@/components/admin/page-header";
import { changeText } from "@/components/admin/settings/change-text";
import { adminConfig } from "@/config";
import { getAdminNavigation } from "@/features/navigation/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.menus;

export const metadata: Metadata = { title: copy.title };

export default function AdminMenusPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={copy.title} text={copy.text} />
      <Suspense
        fallback={
          <div className="h-[700px] animate-pulse rounded-[20px] bg-muted" />
        }
      >
        <Menus />
      </Suspense>
    </div>
  );
}

async function Menus() {
  await requireAdmin("catalog");
  const nav = await getAdminNavigation();
  return (
    <MenusForm
      defaultValues={nav.values}
      defaults={nav.defaults}
      saved={nav.saved}
      change={changeText(nav.change)}
      collections={nav.collections}
    />
  );
}
