import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/admin/page-header";
import { StaffList } from "@/components/admin/staff/staff-list";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { listStaff } from "@/features/staff/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.staff;

export const metadata: Metadata = { title: copy.title };

export default function AdminStaffPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={copy.title}
        text={copy.text}
        actions={
          <Button asChild variant="gold">
            <Link href="/admin/staff/new">
              <Plus aria-hidden />
              {copy.add}
            </Link>
          </Button>
        }
      />
      <Suspense
        fallback={
          <div className="h-80 animate-pulse rounded-[20px] bg-muted" />
        }
      >
        <Staff />
      </Suspense>
    </div>
  );
}

async function Staff() {
  const admin = await requireAdmin("staff");
  const rows = await listStaff();
  if (rows.length === 0) {
    return (
      <p className="rounded-[20px] border border-dashed bg-card px-6 py-12 text-center text-muted-foreground">
        {copy.empty}
      </p>
    );
  }
  return <StaffList rows={rows} currentId={admin.id} />;
}
