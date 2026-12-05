import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { DeleteOfferButton } from "@/components/admin/offers/delete-offer-button";
import { OfferForm } from "@/components/admin/offers/offer-form";
import { adminConfig } from "@/config";
import {
  getAdminOffer,
  getOfferFormOptions,
} from "@/features/offers/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.offers;

export const metadata: Metadata = { title: copy.title };

export default function EditOfferPage({
  params,
}: PageProps<"/admin/offers/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-6">
          <div className="h-10 w-72 animate-pulse rounded-full bg-muted" />
          <div className="h-[600px] animate-pulse rounded-[20px] bg-muted" />
        </div>
      }
    >
      <EditOffer params={params} />
    </Suspense>
  );
}

async function EditOffer({
  params,
}: Pick<PageProps<"/admin/offers/[id]">, "params">) {
  await requireAdmin("catalog");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const [offer, options] = await Promise.all([
    getAdminOffer(id.data),
    getOfferFormOptions(),
  ]);
  if (!offer) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          href="/admin/offers"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-heading"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {copy.form.back}
        </Link>
        <h1 className="admin-page-title">{offer.values.title}</h1>
      </div>
      <OfferForm
        offerId={offer.id}
        defaultValues={offer.values}
        options={options}
      />
      <DeleteOfferButton offerId={offer.id} />
    </div>
  );
}
