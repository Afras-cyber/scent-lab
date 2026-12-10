import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { WhatsappReviewForm } from "@/components/admin/reviews/whatsapp-review-form";
import { adminConfig } from "@/config";
import {
  getReviewProducts,
  getWhatsappReview,
} from "@/features/reviews/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.reviews.form;

export const metadata: Metadata = { title: copy.editTitle };

/** Edits a review staff added from WhatsApp (website reviews aren't edited). */
export default function EditReviewPage({
  params,
  searchParams,
}: PageProps<"/admin/reviews/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          href="/admin/reviews?status=approved"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-heading"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {copy.back}
        </Link>
        <h1 className="admin-page-title">{copy.editTitle}</h1>
      </div>
      <Suspense
        fallback={
          <div className="h-[600px] animate-pulse rounded-[20px] bg-muted" />
        }
      >
        <EditReview params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function EditReview({
  params,
  searchParams,
}: Pick<PageProps<"/admin/reviews/[id]">, "params" | "searchParams">) {
  await requireAdmin("reviews");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const [review, products, query] = await Promise.all([
    getWhatsappReview(id.data),
    getReviewProducts(),
    searchParams,
  ]);
  if (!review) notFound();

  return (
    <>
      {query.saved === "1" && (
        <p
          role="status"
          className="rounded-2xl bg-whatsapp/15 px-4 py-3 text-sm font-medium text-whatsapp"
        >
          {copy.saved}
        </p>
      )}
      <WhatsappReviewForm
        reviewId={review.id}
        defaultValues={review.values}
        products={products}
        image={review.image}
      />
    </>
  );
}
