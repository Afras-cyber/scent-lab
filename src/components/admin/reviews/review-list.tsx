import {
  BadgeCheck,
  ImageIcon,
  MessageCircle,
  Mic,
  PenLine,
  Store,
} from "lucide-react";
import Link from "next/link";

import { Stars } from "@/components/product/rating";
import { adminConfig } from "@/config";
import type { AdminReview } from "@/features/reviews/admin-queries";
import { REVIEW_STATUSES, type ReviewStatus } from "@/features/reviews/schemas";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

import { ReviewActions } from "./review-actions";

const copy = adminConfig.reviews;

export function ReviewTabs({
  status,
  counts,
}: {
  status: ReviewStatus;
  counts: Record<ReviewStatus, number>;
}) {
  return (
    <nav aria-label={copy.title}>
      <ul className="flex gap-2 overflow-x-auto max-sm:-mx-4 max-sm:px-4">
        {REVIEW_STATUSES.map((s) => {
          const active = s === status;
          return (
            <li key={s}>
              <Link
                href={
                  s === "pending"
                    ? "/admin/reviews"
                    : `/admin/reviews?status=${s}`
                }
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm whitespace-nowrap transition-colors",
                  active
                    ? "bg-brand-deep font-semibold text-brand-foreground"
                    : "border bg-card text-heading hover:bg-muted",
                )}
              >
                {copy.statuses[s]}
                <span
                  className={cn(
                    "text-xs tabular-nums",
                    active
                      ? "text-brand-foreground/70"
                      : "text-muted-foreground",
                  )}
                >
                  {counts[s]}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Reviews as cards. The text is rendered as plain text, never as HTML. */
export function ReviewList({
  rows,
  canDelete,
}: {
  rows: AdminReview[];
  canDelete: boolean;
}) {
  return (
    <ul className="flex flex-col gap-4">
      {rows.map((r) => (
        <li
          key={r.id}
          className="flex flex-col gap-4 rounded-[20px] border bg-card p-5 lg:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              {r.product ? (
                <Link
                  href={`/product/${r.product.slug}`}
                  target="_blank"
                  className="font-display text-lg font-semibold text-heading hover:underline"
                >
                  {r.product.name}
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-display text-lg font-semibold text-heading">
                  <Store className="size-4 text-gold-ink" aria-hidden />
                  {copy.shopReview}
                </span>
              )}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="sr-only">
                  {fillMessage(copy.stars, { count: r.rating })}
                </span>
                <Stars value={r.rating} className="[&_svg]:size-4" />
                <span className="font-medium text-heading">
                  {r.customerName}
                </span>
                {r.location && (
                  <span className="text-muted-foreground">{r.location}</span>
                )}
                <span className="text-muted-foreground">
                  {formatDateTime(r.createdAt)}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {r.source === "whatsapp" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-whatsapp px-2.5 py-1 font-semibold text-white">
                  <MessageCircle className="size-3.5" aria-hidden />
                  {copy.sources.whatsapp}
                </span>
              )}
              {r.hasAudio && (
                <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold text-heading">
                  <Mic className="size-3.5" aria-hidden />
                  {copy.voiceNote}
                </span>
              )}
              {r.hasImage && (
                <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold text-heading">
                  <ImageIcon className="size-3.5" aria-hidden />
                  {copy.screenshot}
                </span>
              )}
              {r.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-whatsapp/15 px-2.5 py-1 font-semibold text-whatsapp">
                  <BadgeCheck className="size-3.5" aria-hidden />
                  {copy.verified}
                </span>
              )}
              {r.orderCode && (
                <Link
                  href={`/admin/orders/${r.orderCode}`}
                  className="rounded-full border px-2.5 py-1 font-semibold text-heading hover:bg-muted"
                >
                  {copy.order} {r.orderCode}
                </Link>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            {r.title && (
              <p className="font-semibold break-words text-heading">
                {r.title}
              </p>
            )}
            <p className="text-sm break-words whitespace-pre-line text-foreground">
              {r.body}
            </p>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3 border-t pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <ReviewActions
                id={r.id}
                status={r.status}
                canDelete={canDelete}
              />
              {r.source === "whatsapp" && (
                <Link
                  href={`/admin/reviews/${r.id}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm font-medium text-heading hover:bg-muted"
                >
                  <PenLine className="size-4" aria-hidden />
                  {copy.edit}
                </Link>
              )}
            </div>
            {r.moderatedAt && r.moderatedBy && (
              <span className="text-xs text-muted-foreground">
                {copy.statuses[r.status]} ·{" "}
                {fillMessage(copy.moderated, {
                  date: formatDateTime(r.moderatedAt),
                  name: r.moderatedBy,
                })}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
