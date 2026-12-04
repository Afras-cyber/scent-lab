import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold lg:text-4xl">{copy.title}</h1>
          <p className="max-w-2xl text-muted-foreground">{copy.text}</p>
        </div>
        <Button asChild variant="gold">
          <Link href="/admin/staff/new">
            <Plus aria-hidden />
            {copy.add}
          </Link>
        </Button>
      </div>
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
