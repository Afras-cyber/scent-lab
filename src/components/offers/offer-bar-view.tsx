"use client";

import { ArrowRight, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { offersConfig } from "@/config";
import { useNow } from "@/features/offers/clock";
import { closeOffer, offerHiddenCss } from "@/features/offers/dismiss";
import { cn } from "@/lib/utils";

import { Countdown } from "./countdown";

const copy = offersConfig;

/**
 * The offer bar (docs/figma/OfferBar.png, restyled): an emerald gradient with
 * a slow shine, a glowing gold pill, the title and a countdown chip that
 * turns gold in the last day. Two lines on phones, one centred line on
 * desktop with a "Shop now" pill. The whole strip links to the offer; the X
 * closes it until the offer changes (see features/offers/dismiss.ts). It
 * hides itself when the offer ends and refreshes the page's prices.
 */
export function OfferBarView({
  badge,
  title,
  endsAt,
  href,
  closeKey,
  className,
}: {
  badge: string;
  title: string;
  endsAt: string;
  href: string;
  closeKey: string;
  className?: string;
}) {
  const router = useRouter();
  const now = useNow();
  const ended = now !== null && Date.parse(endsAt) <= now;

  useEffect(() => {
    if (ended) router.refresh();
  }, [ended, router]);

  if (ended) return null;

  return (
    <aside
      aria-label={title}
      data-offer-bar
      className={cn(
        "relative isolate overflow-hidden border-b border-gold/40 bg-offer-gradient text-white",
        className,
      )}
    >
      <style>{offerHiddenCss(closeKey)}</style>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-[35%] animate-offer-shine bg-gradient-to-r from-transparent via-white/15 to-transparent motion-reduce:hidden"
      />
      <div className="container-page flex items-center gap-2 py-3.5 max-lg:pr-2 lg:py-3">
        <Link
          href={href}
          className="group flex min-w-0 flex-1 items-center gap-3.5 lg:justify-center lg:gap-4"
        >
          <span className="shrink-0 rounded-xl bg-gradient-to-br from-[#e2c766] to-gold px-3 py-1.5 text-sm font-bold tracking-wide whitespace-nowrap text-brand-deep uppercase shadow-[0_0_18px_rgba(189,162,61,0.45)] lg:rounded-full lg:px-3.5 lg:py-1">
            {badge}
          </span>
          <span className="flex min-w-0 flex-col gap-0.5 lg:flex-row lg:items-center lg:gap-3">
            <span className="flex min-w-0 items-center gap-2 text-[17px] font-semibold lg:text-base">
              <Sparkles
                className="size-4 shrink-0 text-gold max-lg:hidden"
                aria-hidden
              />
              <span className="truncate">{title}</span>
            </span>
            <Countdown
              endsAt={endsAt}
              template={copy.endsIn}
              className="text-sm text-white/85"
              timeClassName="rounded-md bg-black/25 px-1.5 py-0.5 font-semibold text-white data-[final-day]:text-[#f0d97a]"
            />
          </span>
          <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-gold/70 px-3.5 py-1 text-sm font-semibold text-gold transition-colors group-hover:bg-gold group-hover:text-brand-deep lg:inline-flex">
            {copy.shopNow}
            <ArrowRight className="size-4" aria-hidden />
          </span>
        </Link>
        <button
          type="button"
          onClick={() => closeOffer(closeKey)}
          aria-label={copy.close}
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white lg:size-9"
        >
          <X className="size-6 lg:size-5" strokeWidth={2.5} aria-hidden />
        </button>
      </div>
    </aside>
  );
}
