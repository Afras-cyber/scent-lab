import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BannerForm } from "@/components/admin/banners/banner-form";
import { adminConfig } from "@/config";
import { EMPTY_BANNER } from "@/features/banners/schemas";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.banners;

export const metadata: Metadata = { title: copy.form.newTitle };

export default function NewBannerPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          href="/admin/banners"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-heading"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {copy.form.back}
        </Link>
        <h1 className="text-3xl font-semibold lg:text-4xl">
          {copy.form.newTitle}
        </h1>
      </div>
      <Suspense
        fallback={
          <div className="h-[600px] animate-pulse rounded-[20px] bg-muted" />
        }
      >
        <NewBannerForm />
      </Suspense>
    </div>
  );
}

async function NewBannerForm() {
  await requireAdmin("catalog");
  return <BannerForm defaultValues={EMPTY_BANNER} />;
}
