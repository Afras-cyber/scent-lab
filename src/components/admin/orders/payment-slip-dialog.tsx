"use client";

import { Download, ExternalLink, Eye, Loader2, X } from "lucide-react";
import { Dialog } from "radix-ui";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.orders.detail.payment;

/**
 * "View payment slip" button and the modal that shows the slip: the image,
 * or the PDF in a frame. Both load from the staff-only payment-slip route.
 * The dashboard passes its own button and a link to the order.
 */
export function PaymentSlipDialog({
  orderCode,
  type,
  trigger,
  orderLink,
}: {
  orderCode: string;
  type: "image" | "pdf";
  trigger?: ReactNode;
  orderLink?: string;
}) {
  const src = `/admin/orders/${orderCode}/payment-slip`;
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  return (
    <Dialog.Root
      onOpenChange={(open) => {
        if (open) setState("loading");
      }}
    >
      <Dialog.Trigger asChild>
        {trigger ?? (
          <Button variant="outline" size="sm" className="w-fit">
            <Eye aria-hidden />
            {copy.viewSlip}
          </Button>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-brand-darkest/60 backdrop-blur-[2px] data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[20px] bg-card shadow-2xl outline-none data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in">
          <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
            <div className="flex min-w-0 flex-col gap-0.5">
              <Dialog.Title className="font-display text-lg font-semibold text-heading">
                {copy.slipTitle} · {orderCode}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-muted-foreground">
                {fillMessage(copy.slipText, { orderCode })}
              </Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Close"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground transition-colors hover:bg-secondary/70"
            >
              <X className="size-4" aria-hidden />
            </Dialog.Close>
          </div>

          <div className="relative flex min-h-64 flex-1 items-center justify-center overflow-auto bg-muted p-4">
            {state === "loading" && (
              <Loader2
                className="absolute size-8 animate-spin text-gold"
                aria-hidden
              />
            )}
            {state === "error" ? (
              <p className="px-6 text-center text-sm text-destructive">
                {copy.slipError}
              </p>
            ) : type === "image" ? (
              // A private, authenticated route: next/image can't optimise it.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={src}
                alt={copy.slipTitle}
                onLoad={() => setState("ready")}
                onError={() => setState("error")}
                className="max-h-[calc(100dvh-12rem)] w-auto max-w-full rounded-xl object-contain shadow-sm"
              />
            ) : (
              <iframe
                src={src}
                title={copy.slipTitle}
                onLoad={() => setState("ready")}
                className="h-[calc(100dvh-12rem)] w-full rounded-xl bg-white"
              />
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t px-5 py-3">
            {orderLink && (
              <Button asChild size="sm" className="max-sm:w-full sm:mr-auto">
                <Link href={`/admin/orders/${orderCode}`}>{orderLink}</Link>
              </Button>
            )}
            <Button asChild variant="outline" size="sm">
              <a href={src} download>
                <Download aria-hidden />
                {copy.downloadSlip}
              </a>
            </Button>
            <Button asChild variant="outline" size="sm">
              <a href={src} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden />
                {copy.openSlip}
              </a>
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
