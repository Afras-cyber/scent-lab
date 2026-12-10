import { CircleCheck, MessageCircle, Store } from "lucide-react";
import type { ReactNode } from "react";

import { reviewsConfig } from "@/config";
import type { Review, ReviewSummary } from "@/features/catalog/types";

import { Stars } from "./rating";
import { ReviewScreenshot } from "./review-screenshot";
import { VoiceNote } from "./voice-note";

const copy = reviewsConfig.card;

// Rating summary and review cards, shared by the home page and product page.

const numberFormat = new Intl.NumberFormat("en-LK");

export function SummaryCard({
  summary,
  children,
}: {
  summary: ReviewSummary;
  /** Extra content at the bottom, e.g. a "Write a review" button. */
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-[20px] bg-card p-6 shadow-sm lg:p-8">
      <div className="flex items-center gap-4 lg:flex-col lg:items-start lg:gap-3">
        <p className="font-serif text-5xl font-semibold text-heading lg:text-7xl">
          {summary.average.toFixed(1)}
          <span className="sr-only"> out of 5</span>
        </p>
        <div className="flex flex-col gap-1.5">
          <Stars
            value={summary.average}
            className="[&_svg]:size-4 lg:[&_svg]:size-5"
          />
          <p className="text-xs text-muted-foreground lg:text-sm">
            Based on {numberFormat.format(summary.total)}{" "}
            {summary.total === 1 ? "review" : "reviews"}
          </p>
        </div>
      </div>
      <ul className="flex flex-col gap-2 max-lg:hidden">
        {[5, 4, 3, 2, 1].map((stars) => {
          const count = summary.counts[stars - 1]!;
          const share = summary.total ? (count / summary.total) * 100 : 0;
          return (
            <li key={stars} className="flex items-center gap-2 text-xs">
              <span className="w-6 text-muted-foreground">{stars}★</span>
              <span
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                role="img"
                aria-label={`${stars} stars: ${count}`}
              >
                <span
                  className="block h-full rounded-full bg-primary"
                  style={{ width: `${share}%` }}
                />
              </span>
            </li>
          );
        })}
      </ul>
      {children}
    </div>
  );
}

export function ReviewCard({ review }: { review: Review }) {
  return (
    <figure className="flex flex-col gap-4 self-start rounded-[20px] bg-card p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Stars value={review.rating} className="[&_svg]:size-4" />
        <span className="flex flex-wrap gap-1.5">
          {review.isShopReview && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-1 text-[11px] font-semibold text-gold-ink">
              <Store className="size-3" aria-hidden />
              {copy.shop}
            </span>
          )}
          {review.fromWhatsapp && (
            <span className="inline-flex items-center gap-1 rounded-full bg-whatsapp/15 px-2.5 py-1 text-[11px] font-semibold text-whatsapp">
              <MessageCircle className="size-3" aria-hidden />
              {copy.whatsapp}
            </span>
          )}
        </span>
      </div>
      {review.voiceNote && (
        <VoiceNote
          src={review.voiceNote.src}
          seconds={review.voiceNote.seconds}
          name={review.customerName}
        />
      )}
      <blockquote className="flex flex-col gap-1.5 text-[15px] leading-relaxed text-heading">
        {review.title && (
          <p className="font-semibold break-words">{review.title}</p>
        )}
        <p className="break-words">“{review.body}”</p>
      </blockquote>
      {review.screenshot && (
        <ReviewScreenshot src={review.screenshot} name={review.customerName} />
      )}
      <figcaption className="flex items-center gap-3">
        <span
          className="inline-flex size-10 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground"
          aria-hidden
        >
          {review.customerName.charAt(0).toUpperCase()}
        </span>
        <span className="flex flex-col">
          <span className="text-sm font-semibold text-heading">
            {review.customerName}
          </span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            {review.isVerified && (
              <>
                <CircleCheck className="size-3.5 text-whatsapp" aria-hidden />
                {copy.verified}
              </>
            )}
            {review.isVerified && review.location && " · "}
            {review.location}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}
