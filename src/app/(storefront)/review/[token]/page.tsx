import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { ReviewLinkForm } from "@/components/review-link/review-link-form";
import { ReviewLinkState } from "@/components/review-link/review-link-state";
import { reviewsConfig } from "@/config";
import { getReviewLinkOrder } from "@/features/reviews/link-queries";
import { verifyReviewLink } from "@/lib/review-link-token";

export const metadata: Metadata = {
  title: reviewsConfig.link.title,
  robots: { index: false, follow: false },
};

/** The review page customers open from the "Ask for review" WhatsApp link. */
export default function ReviewLinkPage({
  params,
}: PageProps<"/review/[token]">) {
  return (
    <div className="container-page py-6 lg:py-12">
      <Suspense
        fallback={
          <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
            <div className="h-44 animate-pulse rounded-[20px] bg-muted" />
            <div className="h-56 animate-pulse rounded-[20px] bg-muted" />
          </div>
        }
      >
        <ReviewLinkContent params={params} />
      </Suspense>
    </div>
  );
}

// Reads the order per request: reviews change as the customer sends them.
async function ReviewLinkContent({
  params,
}: Pick<PageProps<"/review/[token]">, "params">) {
  const { token } = await params;
  // The link's expiry is checked against the clock, so render per request.
  await connection();
  const link = verifyReviewLink(decodeURIComponent(token));
  const order = link.ok ? await getReviewLinkOrder(link.orderId) : null;
  if (!order) return <ReviewLinkState kind="expired" />;
  if (!order.reviewable) return <ReviewLinkState kind="notDelivered" />;
  if (order.shopReviewed && order.items.every((i) => i.reviewed)) {
    return <ReviewLinkState kind="allDone" />;
  }
  return <ReviewLinkForm token={decodeURIComponent(token)} order={order} />;
}
