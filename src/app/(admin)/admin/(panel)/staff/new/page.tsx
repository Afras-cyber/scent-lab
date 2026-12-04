import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { StaffForm } from "@/components/admin/staff/staff-form";
import { adminConfig } from "@/config";
import { EMPTY_STAFF } from "@/features/staff/schemas";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.staff;

export const metadata: Metadata = { title: copy.form.newTitle };

export default function NewStaffPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          href="/admin/staff"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-heading"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {copy.form.back}
        </Link>
        <h1 className="text-3xl font-semibold lg:text-4xl">
          {copy.form.newTitle}
        </h1>
      </div>
      <div className="max-w-3xl">
        <Suspense
          fallback={
            <div className="h-96 animate-pulse rounded-[20px] bg-muted" />
          }
        >
          <NewStaffForm />
        </Suspense>
      </div>
    </div>
  );
}

async function NewStaffForm() {
  await requireAdmin("staff");
  return <StaffForm defaultValues={EMPTY_STAFF} />;
}
