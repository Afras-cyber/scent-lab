"use client";

import { ArrowRight, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog } from "radix-ui";
import { Suspense, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { featuresConfig, homeConfig, siteConfig } from "@/config";
import { cn } from "@/lib/utils";

const copy = homeConfig.welcome;

/** Has this browser closed the greeting before? Unreadable storage counts as
 *  yes, so a private window never greets on every page. */
function seenBefore() {
  try {
    return localStorage.getItem(copy.storageKey) !== null;
  } catch {
    return true;
  }
}

function markSeen() {
  try {
    localStorage.setItem(copy.storageKey, new Date().toISOString());
  } catch {
    // Storage blocked: the greeting closes for this page view only.
  }
}

// Gold sparkles around the logo: position, size and twinkle delay.
const SPARKLES = [
  { className: "top-2 left-[14%]", size: 14, delay: 0 },
  { className: "top-10 right-[12%]", size: 18, delay: 0.8 },
  { className: "top-24 left-[8%]", size: 10, delay: 1.6 },
  { className: "top-4 right-[30%]", size: 8, delay: 2.2 },
  { className: "top-28 right-[6%]", size: 9, delay: 1.2 },
];

function Sparkle({
  className,
  size,
  delay,
}: {
  className: string;
  size: number;
  delay: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden
      className={cn(
        "absolute text-gold motion-safe:animate-twinkle",
        className,
      )}
      style={{ animationDelay: `${delay}s` }}
    >
      <path
        fill="currentColor"
        d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z"
      />
    </svg>
  );
}

/**
 * A one-time greeting on a visitor's first page view: the logo with gold
 * sparkles, a short welcome and a way into the shop. Closing it in any way
 * saves `homeConfig.welcome.storageKey` in localStorage, so it never shows
 * again on that browser. Not on checkout or the pages people open from a
 * WhatsApp link (`skipPaths`).
 */
export function WelcomeDialog() {
  if (!featuresConfig.welcome) return null;
  // usePathname suspends on routes with params unknown at build time.
  return (
    <Suspense fallback={null}>
      <Welcome />
    </Suspense>
  );
}

function Welcome() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (copy.skipPaths.some((p) => pathname.startsWith(p))) return;
    if (seenBefore()) return;
    const timer = setTimeout(() => setOpen(true), copy.delayMs);
    return () => clearTimeout(timer);
  }, [pathname]);

  const onOpenChange = (next: boolean) => {
    if (!next) markSeen();
    setOpen(next);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-brand-darkest/60 backdrop-blur-[3px] data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 outline-none data-[state=closed]:animate-fade-out">
          <div className="relative isolate overflow-hidden rounded-[28px] bg-brand-gradient px-6 pt-10 pb-7 text-center text-brand-foreground shadow-2xl ring-1 ring-gold/30 motion-safe:animate-welcome-pop sm:px-10">
            {/* A light sweep across the card, once after it opens. */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-[40%] bg-gradient-to-r from-transparent via-white/10 to-transparent motion-safe:animate-offer-shine motion-reduce:hidden"
            />
            {/* Soft gold glow behind the logo. */}
            <span
              aria-hidden
              className="absolute top-6 left-1/2 -z-10 size-48 -translate-x-1/2 rounded-full bg-gold/25 blur-3xl motion-safe:animate-twinkle"
            />
            {SPARKLES.map((s) => (
              <Sparkle key={s.className} {...s} />
            ))}

            <Dialog.Close
              aria-label={copy.close}
              className="absolute top-3 right-3 inline-flex size-11 items-center justify-center rounded-full text-brand-foreground/70 transition-colors hover:bg-white/10 hover:text-brand-foreground"
            >
              <X className="size-5" aria-hidden />
            </Dialog.Close>

            <Image
              src={siteConfig.brand.logo.dark}
              alt={siteConfig.legalName}
              width={1300}
              height={436}
              unoptimized
              className="mx-auto h-20 w-auto motion-safe:animate-welcome-rise sm:h-24"
              style={{ animationDelay: "150ms" }}
            />

            <div
              className="mt-6 flex flex-col items-center gap-3 motion-safe:animate-welcome-rise"
              style={{ animationDelay: "300ms" }}
            >
              <span className="rounded-full border border-gold/50 px-3 py-1 text-[11px] font-semibold tracking-[0.18em] text-gold uppercase">
                {copy.eyebrow}
              </span>
              <Dialog.Title className="font-serif text-[28px] leading-tight text-white sm:text-[32px]">
                {copy.title}
              </Dialog.Title>
              <Dialog.Description className="text-sm leading-relaxed text-brand-foreground/80 sm:text-[15px]">
                {copy.text}
              </Dialog.Description>
            </div>

            <div
              className="mt-7 flex flex-col gap-3 motion-safe:animate-welcome-rise"
              style={{ animationDelay: "450ms" }}
            >
              <Dialog.Close asChild>
                <Button variant="gold" size="lg" className="w-full">
                  {copy.cta}
                </Button>
              </Dialog.Close>
              <Link
                href={copy.link.href}
                onClick={() => onOpenChange(false)}
                className="group inline-flex items-center justify-center gap-2 py-2 text-sm font-semibold text-gold"
              >
                {copy.link.label}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-1"
                  aria-hidden
                />
              </Link>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
