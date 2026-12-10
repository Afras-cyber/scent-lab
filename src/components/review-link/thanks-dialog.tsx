"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { Dialog } from "radix-ui";

import { Button } from "@/components/ui/button";
import { reviewsConfig } from "@/config";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = reviewsConfig.link.thanks;

/** "Thank you, {name}!" after the reviews are sent; open while `name` is set. */
export function ThanksDialog({
  name,
  onClose,
}: {
  name: string | null;
  onClose: () => void;
}) {
  return (
    <Dialog.Root open={name !== null} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-brand-darkest/55 backdrop-blur-[2px] data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <Dialog.Content className="fixed inset-x-4 top-1/2 z-50 mx-auto flex max-w-sm -translate-y-1/2 flex-col items-center gap-3 rounded-[28px] bg-card px-6 pt-8 pb-6 text-center shadow-2xl outline-none data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in">
          <span className="relative grid size-20 place-items-center">
            <span
              aria-hidden
              className="absolute inset-0 rounded-full bg-gold/25 [animation-iteration-count:2] motion-safe:animate-ping"
            />
            <span className="relative grid size-20 place-items-center rounded-full bg-gold text-brand-deep shadow-[0_10px_30px_-8px_rgb(189_162_61/0.7)]">
              <Check className="size-10" strokeWidth={3} aria-hidden />
            </span>
          </span>
          <Dialog.Title className="mt-3 font-serif text-2xl text-heading">
            {fillMessage(copy.title, { name: name ?? "" })}
          </Dialog.Title>
          <Dialog.Description className="text-[15px] text-muted-foreground">
            {copy.text}
          </Dialog.Description>
          <div className="mt-3 flex w-full flex-col gap-2">
            <Button asChild variant="gold" size="lg">
              <Link href="/shop">{copy.shop}</Link>
            </Button>
            <Dialog.Close asChild>
              <Button variant="ghost">{copy.close}</Button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
