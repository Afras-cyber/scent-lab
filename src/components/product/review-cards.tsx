import type { ReactNode } from "react";

import type { Review, ReviewSummary } from "@/features/catalog/types";

import { Stars } from "./rating";
import { ReviewAuthor, ReviewBadges } from "./review-parts";
import { ReviewText } from "./review-text";
import { VoiceNote } from "./voice-note";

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
    <div className="flex flex-col gap-4 rounded-[20px] bg-card p-6 shadow-sm md:col-span-2 lg:col-span-1 lg:p-6">
      <div className="flex items-center gap-4 lg:flex-col lg:items-start lg:gap-3">
        <p className="font-serif text-5xl font-semibold text-heading lg:text-6xl">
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
    <figure className="flex h-full flex-col gap-4 rounded-[20px] bg-card p-6 shadow-sm">
      <ReviewBadges review={review} />
      {review.voiceNote && (
        <VoiceNote
          src={review.voiceNote.src}
          seconds={review.voiceNote.seconds}
          name={review.customerName}
        />
      )}
      <ReviewText review={review} />
      <figcaption className="mt-auto">
        <ReviewAuthor review={review} />
      </figcaption>
    </figure>
  );
}
