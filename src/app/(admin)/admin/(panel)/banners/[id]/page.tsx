import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { BannerForm } from "@/components/admin/banners/banner-form";
import { DeleteBannerButton } from "@/components/admin/banners/delete-banner-button";
import { adminConfig } from "@/config";
import { getAdminBanner } from "@/features/banners/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.banners;

export const metadata: Metadata = { title: copy.title };

export default function EditBannerPage({
  params,
  searchParams,
}: PageProps<"/admin/banners/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-6">
          <div className="h-10 w-72 animate-pulse rounded-full bg-muted" />
          <div className="h-[600px] animate-pulse rounded-[20px] bg-muted" />
        </div>
      }
    >
      <EditBanner params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EditBanner({
  params,
  searchParams,
}: Pick<PageProps<"/admin/banners/[id]">, "params" | "searchParams">) {
  await requireAdmin("catalog");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const [banner, query] = await Promise.all([
    getAdminBanner(id.data),
    searchParams,
  ]);
  if (!banner) notFound();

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
          {banner.values.title}
        </h1>
      </div>
      <BannerForm
        bannerId={banner.id}
        defaultValues={banner.values}
        imageDesktop={banner.imageDesktop}
        imageMobile={banner.imageMobile}
        uploadFailed={query.upload === "failed"}
      />
      <DeleteBannerButton bannerId={banner.id} />
    </div>
  );
}
