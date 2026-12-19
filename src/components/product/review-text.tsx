"use client";

import { ChevronRight, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useEffect, useRef, useState } from "react";

import { reviewsConfig } from "@/config";
import type { Review } from "@/features/catalog/types";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

import { ReviewAuthor, ReviewBadges } from "./review-parts";
import { VoiceNote } from "./voice-note";

const copy = reviewsConfig.card;

/**
 * A review's text cut to five lines (with the title). On large screens every
 * card keeps room for five, so cards in a row are the same size. When the
 * text is longer, "Read more" opens it in full in a dialog.
 */
export function ReviewText({ review }: { review: Review }) {
  const body = useRef<HTMLParagraphElement>(null);
  const [cut, setCut] = useState(false);

  useEffect(() => {
    const el = body.current;
    if (!el) return;
    const measure = () => setCut(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const name = review.customerName;

  return (
    <div className="flex flex-col gap-2">
      <blockquote className="flex flex-col gap-1.5 text-[15px] leading-relaxed text-heading lg:min-h-[5lh]">
        {review.title && (
          <p className="line-clamp-1 font-semibold break-words">
            {review.title}
          </p>
        )}
        <p
          ref={body}
          className={cn(
            "break-words",
            review.title ? "line-clamp-4" : "line-clamp-5",
          )}
        >
          “{review.body}”
        </p>
      </blockquote>
      <Dialog.Root>
        {/* Always laid out, so the card doesn't move once it is measured. */}
        <Dialog.Trigger
          aria-label={fillMessage(copy.readMoreLabel, { name })}
          aria-hidden={!cut}
          tabIndex={cut ? undefined : -1}
          className={cn(
            "inline-flex w-fit items-center gap-0.5 text-xs font-semibold text-gold-ink underline-offset-2 hover:underline",
            !cut && "invisible",
          )}
        >
          {copy.readMore}
          <ChevronRight className="size-3.5" aria-hidden />
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-brand-darkest/60 backdrop-blur-[3px] data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed top-1/2 left-1/2 z-50 flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-[520px] -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-[20px] bg-card p-6 pt-14 shadow-2xl outline-none data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in lg:p-8 lg:pt-16"
          >
            <Dialog.Title className="sr-only">
              {fillMessage(copy.dialogTitle, { name })}
            </Dialog.Title>
            <Dialog.Close
              aria-label={copy.close}
              className="absolute top-3 right-3 grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-heading"
            >
              <X className="size-5" aria-hidden />
            </Dialog.Close>
            <ReviewBadges review={review} />
            {review.voiceNote && (
              <VoiceNote
                src={review.voiceNote.src}
                seconds={review.voiceNote.seconds}
                name={name}
              />
            )}
            <blockquote className="flex flex-col gap-2 text-[15px] leading-relaxed text-heading">
              {review.title && (
                <p className="font-semibold break-words">{review.title}</p>
              )}
              <p className="break-words whitespace-pre-line">“{review.body}”</p>
            </blockquote>
            <ReviewAuthor review={review} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
