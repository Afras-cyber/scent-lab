"use client";

import { ChevronRight, MessageCircle, X } from "lucide-react";
import Image from "next/image";
import { Dialog } from "radix-ui";

import { reviewsConfig } from "@/config";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = reviewsConfig.card;

/**
 * The "via WhatsApp" pill as a button: it opens the chat screenshot staff
 * attached to the review.
 */
export function ReviewScreenshot({ src, name }: { src: string; name: string }) {
  const alt = fillMessage(copy.screenshotAlt, { name });
  return (
    <Dialog.Root>
      <Dialog.Trigger
        aria-label={copy.screenshot}
        title={copy.screenshot}
        className="inline-flex items-center gap-0.5 rounded-full bg-whatsapp/15 py-0.5 pr-1 pl-2 text-[11px] font-semibold text-whatsapp transition-colors outline-none hover:bg-whatsapp hover:text-white focus-visible:ring-2 focus-visible:ring-whatsapp/40"
      >
        <MessageCircle className="size-3" aria-hidden />
        {copy.whatsapp}
        <ChevronRight className="size-3" aria-hidden />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-brand-darkest/80 backdrop-blur-[2px] data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 outline-none data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in"
        >
          <Dialog.Title className="sr-only">{alt}</Dialog.Title>
          <Image
            src={src}
            alt={alt}
            width={700}
            height={1400}
            className="h-auto max-h-[85dvh] w-auto max-w-full rounded-2xl bg-white object-contain shadow-2xl"
          />
          <Dialog.Close
            aria-label={copy.close}
            className="absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-white/90 text-brand-deep shadow"
          >
            <X className="size-5" aria-hidden />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
