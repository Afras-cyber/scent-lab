import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { OfferForm } from "@/components/admin/offers/offer-form";
import { adminConfig } from "@/config";
import { getOfferFormOptions } from "@/features/offers/admin-queries";
import { EMPTY_OFFER } from "@/features/offers/schemas";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.offers;

export const metadata: Metadata = { title: copy.form.newTitle };

export default function NewOfferPage() {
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
        <h1 className="admin-page-title">{copy.form.newTitle}</h1>
      </div>
      <Suspense
        fallback={
          <div className="h-[600px] animate-pulse rounded-[20px] bg-muted" />
        }
      >
        <NewOfferForm />
      </Suspense>
    </div>
  );
}

async function NewOfferForm() {
  await requireAdmin("catalog");
  const options = await getOfferFormOptions();
  return <OfferForm defaultValues={EMPTY_OFFER} options={options} />;
}
