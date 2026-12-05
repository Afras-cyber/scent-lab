"use client";

import { Banknote, Search, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type RefObject } from "react";

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { adminConfig } from "@/config";
import { cn } from "@/lib/utils";

import { ordersSearchHref, SEARCH_ATTR } from "./order-search-href";

const copy = adminConfig.search;

const variants = {
  // On the dark sidebar.
  dark: {
    box: "h-12 rounded-2xl border border-white/12 bg-white/5 px-4 focus-within:border-gold/70",
    icon: "opacity-80",
    input:
      "text-brand-foreground placeholder:text-brand-foreground/60 lg:text-[15px]",
    kbd: "border-white/15 bg-white/10 text-brand-foreground/80",
  },
  // On a page (the dashboard).
  light: {
    box: "h-14 rounded-[20px] border bg-card px-5 shadow-sm focus-within:border-gold focus-within:ring-[3px] focus-within:ring-ring/30",
    icon: "text-muted-foreground",
    input: "text-heading placeholder:text-muted-foreground/80",
    kbd: "border-border bg-muted text-muted-foreground",
  },
} as const;

/** Order search box: goes to the orders list with `?q=`. */
export function OrderSearchForm({
  variant,
  placeholder = copy.placeholder,
  scope,
  inputRef,
  onDone,
  className,
}: {
  variant: keyof typeof variants;
  placeholder?: string;
  /** Lets the "/" shortcut find it: `page` boxes are focused first. */
  scope?: "page" | "menu";
  inputRef?: RefObject<HTMLInputElement | null>;
  onDone?: () => void;
  className?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const v = variants[variant];

  return (
    <form
      role="search"
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        router.push(ordersSearchHref(value));
        setValue("");
        onDone?.();
      }}
    >
      <label className={cn("flex items-center gap-3 transition-colors", v.box)}>
        <Search className={cn("size-5 shrink-0", v.icon)} aria-hidden />
        <span className="sr-only">{copy.label}</span>
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          {...(scope && { [SEARCH_ATTR]: scope })}
          enterKeyHint="search"
          autoComplete="off"
          maxLength={100}
          placeholder={placeholder}
          className={cn(
            "min-w-0 flex-1 bg-transparent text-base outline-none [&::-webkit-search-cancel-button]:hidden",
            v.input,
          )}
        />
        <kbd
          aria-hidden
          className={cn(
            "rounded-md border px-1.5 font-sans text-xs leading-5 max-lg:hidden",
            v.kbd,
          )}
        >
          /
        </kbd>
      </label>
    </form>
  );
}

/**
 * Pressing "/" outside a field focuses the page's search box, then the
 * sidebar's; with neither on screen it calls `onOpen` (the search sheet).
 */
export function useSearchShortcut(onOpen: () => void) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest("input, textarea, select, [contenteditable='true']")
      ) {
        return;
      }
      e.preventDefault();
      const visible = (scope: string) =>
        [
          ...document.querySelectorAll<HTMLInputElement>(
            `[${SEARCH_ATTR}="${scope}"]`,
          ),
        ].find((el) => el.offsetParent !== null);
      const box = visible("page") ?? visible("menu");
      if (box) box.focus();
      else onOpen();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onOpen]);
}

/**
 * Full-screen search on phones (a centred panel on desktop, for the
 * collapsed sidebar): the box with the keyboard up, what it can find, and
 * shortcuts to the two lists staff check most.
 */
export function OrderSearchSheet({
  open,
  onOpenChange,
  newOrders,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  newOrders: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const close = () => onOpenChange(false);
  const shortcut =
    "flex h-14 items-center gap-3 rounded-2xl border bg-card px-4 font-medium text-heading transition-colors hover:border-gold/60";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showClose={false}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          inputRef.current?.focus();
        }}
        className="inset-0 h-dvh max-h-none gap-6 rounded-none px-4 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] lg:inset-x-auto lg:top-24 lg:bottom-auto lg:left-1/2 lg:h-auto lg:w-[36rem] lg:-translate-x-1/2 lg:rounded-[20px] lg:p-6"
      >
        <SheetTitle className="sr-only">{copy.label}</SheetTitle>
        <div className="flex items-center gap-2">
          <OrderSearchForm
            variant="light"
            inputRef={inputRef}
            onDone={close}
            className="flex-1"
          />
          <button
            type="button"
            onClick={close}
            className="h-11 shrink-0 rounded-full px-3 font-medium text-heading hover:bg-muted"
          >
            {copy.cancel}
          </button>
        </div>
        <p className="px-1 text-sm text-muted-foreground">{copy.help}</p>
        <div className="flex flex-col gap-3">
          <span className="px-1 text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
            {copy.quick}
          </span>
          <Link
            href="/admin/orders?status=pending"
            onClick={close}
            className={shortcut}
          >
            <ShoppingBag className="size-5 text-stat-amber" aria-hidden />
            {copy.newOrders}
            {newOrders > 0 && (
              <span className="ml-auto text-sm text-muted-foreground tabular-nums">
                {newOrders}
              </span>
            )}
          </Link>
          <Link
            href="/admin/orders?payment=awaiting_verification"
            onClick={close}
            className={shortcut}
          >
            <Banknote className="size-5 text-stat-blue" aria-hidden />
            {copy.toVerify}
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}
