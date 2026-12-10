import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { WhatsappReviewForm } from "@/components/admin/reviews/whatsapp-review-form";
import { adminConfig } from "@/config";
import { getReviewProducts } from "@/features/reviews/admin-queries";
import { SHOP_REVIEW } from "@/features/reviews/schemas";
import { requireAdmin } from "@/lib/auth/guards";
import { isoToColomboInput } from "@/lib/colombo-time";

const copy = adminConfig.reviews.form;

export const metadata: Metadata = { title: copy.newTitle };

export default function NewReviewPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          href="/admin/reviews"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-heading"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {copy.back}
        </Link>
        <h1 className="admin-page-title">{copy.newTitle}</h1>
      </div>
      <Suspense
        fallback={
          <div className="h-[600px] animate-pulse rounded-[20px] bg-muted" />
        }
      >
        <NewReviewForm />
      </Suspense>
    </div>
  );
}

async function NewReviewForm() {
  await requireAdmin("reviews");
  const products = await getReviewProducts();
  return (
    <WhatsappReviewForm
      products={products}
      defaultValues={{
        productId: SHOP_REVIEW,
        customerName: "",
        location: "",
        rating: 5,
        body: "",
        receivedOn: isoToColomboInput(new Date().toISOString()).slice(0, 10),
        orderCode: "",
        consent: false,
      }}
    />
  );
}
