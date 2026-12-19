import { CircleCheck, MessageCircle, Store } from "lucide-react";

import { reviewsConfig } from "@/config";
import type { Review } from "@/features/catalog/types";

import { Stars } from "./rating";
import { ReviewScreenshot } from "./review-screenshot";

const copy = reviewsConfig.card;

// Pieces shared by the review card and its "Read more" dialog.

/** Stars and the "About AYAD" / "via WhatsApp" pills. */
export function ReviewBadges({ review }: { review: Review }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Stars value={review.rating} className="[&_svg]:size-4" />
      <span className="flex flex-wrap gap-1.5">
        {review.isShopReview && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-semibold text-gold-ink">
            <Store className="size-2.5" aria-hidden />
            {copy.shop}
          </span>
        )}
        {review.screenshot ? (
          <ReviewScreenshot
            src={review.screenshot}
            name={review.customerName}
          />
        ) : (
          review.fromWhatsapp && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-whatsapp/15 px-2 py-0.5 text-[9px] font-semibold text-whatsapp">
              <MessageCircle className="size-2.5" aria-hidden />
              {copy.whatsapp}
            </span>
          )
        )}
      </span>
    </div>
  );
}

/** Initial, name, "Verified buyer" and city. */
export function ReviewAuthor({ review }: { review: Review }) {
  return (
    <span className="flex items-center gap-3">
      <span
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground"
        aria-hidden
      >
        {review.customerName.charAt(0).toUpperCase()}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-semibold break-words text-heading">
          {review.customerName}
        </span>
        <span className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-xs text-muted-foreground">
          {review.isVerified && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <CircleCheck className="size-3.5 text-whatsapp" aria-hidden />
              {copy.verified}
            </span>
          )}
          {review.location && (
            <span className="whitespace-nowrap">
              {review.isVerified && "· "}
              {review.location}
            </span>
          )}
        </span>
      </span>
    </span>
  );
}
