"use client";

import { CircleCheck, MessageCircle, Send, Star } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { markReviewRequested } from "@/features/orders/admin-actions";
import type { AdminOrder } from "@/features/orders/admin-queries";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.orders.detail.review;

/**
 * The "Ask for review" banner on dispatched and delivered orders. Big until
 * staff send the link, then a slim "sent … by …" row with Send again, and
 * "left a review" once one came in. The button is a plain link so phones
 * open WhatsApp at once; the click also records the request.
 */
export function ReviewRequest({
  orderId,
  firstName,
  review,
  whatsappHref,
}: {
  orderId: string;
  firstName: string;
  review: NonNullable<AdminOrder["review"]>;
  /** wa.me link to the customer with the review request text. */
  whatsappHref: string;
}) {
  const [pending, startTransition] = useTransition();
  const record = () =>
    startTransition(async () => {
      await markReviewRequested(orderId);
    });

  if (review.received) {
    return (
      <section
        id="review"
        className="flex scroll-mt-20 flex-wrap items-center justify-between gap-3 rounded-[20px] border bg-card px-4 py-3 lg:px-5"
      >
        <p className="inline-flex items-center gap-2 font-medium text-heading">
          <CircleCheck className="size-5 text-whatsapp" aria-hidden />
          {fillMessage(copy.received, { name: firstName })}
        </p>
        <Link
          href="/admin/reviews"
          className="text-gold-ink underline-offset-2 hover:underline sm:text-sm"
        >
          {copy.viewReviews}
        </Link>
      </section>
    );
  }

  if (review.requestedAt) {
    const date = formatDateTime(review.requestedAt);
    return (
      <section
        id="review"
        className="flex scroll-mt-20 flex-col gap-3 rounded-[20px] border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between lg:px-5"
      >
        <p className="inline-flex items-center gap-2 text-heading">
          <Send className="size-4 shrink-0 text-gold-ink" aria-hidden />
          {review.requestedBy
            ? fillMessage(copy.sentBy, { date, by: review.requestedBy })
            : fillMessage(copy.sent, { date })}
        </p>
        <Button asChild variant="outline" className="max-sm:w-full">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={record}
            aria-disabled={pending || undefined}
          >
            <MessageCircle aria-hidden />
            {copy.again}
          </a>
        </Button>
      </section>
    );
  }

  return (
    <section
      id="review"
      aria-labelledby="review-request-title"
      className="relative flex scroll-mt-20 flex-col gap-4 overflow-hidden rounded-[20px] bg-brand-gradient p-5 text-brand-foreground sm:flex-row sm:items-center sm:justify-between lg:p-6"
    >
      <span
        aria-hidden
        className="absolute -top-16 -right-10 size-48 rounded-full bg-gold/20 blur-3xl"
      />
      <div className="relative flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gold/15 text-gold ring-1 ring-gold/40">
          <Star className="size-6 fill-current" aria-hidden />
        </span>
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold tracking-[0.18em] text-gold uppercase">
            {copy.eyebrow}
          </span>
          <h2
            id="review-request-title"
            className="text-xl font-semibold text-brand-foreground"
          >
            {fillMessage(copy.title, { name: firstName })}
          </h2>
          <p className="max-w-xl text-sm text-brand-foreground/75">
            {copy.text}
          </p>
        </div>
      </div>
      <Button
        asChild
        variant="whatsapp"
        size="lg"
        className={cn(
          "relative shrink-0 max-sm:w-full",
          pending && "opacity-80",
        )}
      >
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={record}
        >
          <MessageCircle aria-hidden />
          {copy.send}
        </a>
      </Button>
    </section>
  );
}
