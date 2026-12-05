"use client";

import {
  ArrowRight,
  Banknote,
  Loader2,
  Search,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { adminConfig } from "@/config";
import { useOrderQuickSearch } from "@/features/orders/quick-search-hooks";
import { useOrderSearchStore } from "@/features/orders/search-store";
import { formatDate } from "@/lib/format";
import { formatLkPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

import { ordersSearchHref, SEARCH_ATTR } from "./order-search-href";
import { OrderStatusBadge } from "./orders/order-badges";

const copy = adminConfig.search;

const variants = {
  // On the dark sidebar.
  dark: {
    box: "h-11 rounded-2xl border border-white/12 bg-white/5 px-4 text-brand-foreground/60 hover:border-white/25 lg:text-sm",
    icon: "opacity-80 text-brand-foreground",
    kbd: "border-white/15 bg-white/10 text-brand-foreground/80",
  },
  // On a page (the dashboard).
  light: {
    box: "h-12 rounded-[20px] border bg-card px-4 text-muted-foreground/80 shadow-sm hover:border-gold/60",
    icon: "text-muted-foreground",
    kbd: "border-border bg-muted text-muted-foreground",
  },
} as const;

/**
 * Looks like a search box and opens the order search popup. `onOpen` runs
 * first (the drawer closes itself before the popup opens).
 */
export function OrderSearchTrigger({
  variant,
  placeholder = copy.placeholder,
  onOpen,
  className,
}: {
  variant: keyof typeof variants;
  placeholder?: string;
  onOpen?: () => void;
  className?: string;
}) {
  const setOpen = useOrderSearchStore((s) => s.setOpen);
  const v = variants[variant];
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => {
        onOpen?.();
        setOpen(true);
      }}
      className={cn(
        "flex w-full items-center gap-3 text-left transition-colors",
        v.box,
        className,
      )}
    >
      <Search className={cn("size-5 shrink-0", v.icon)} aria-hidden />
      <span className="min-w-0 flex-1 truncate">{placeholder}</span>
      <kbd
        aria-hidden
        className={cn(
          "rounded-md border px-1.5 font-sans text-xs leading-5 max-lg:hidden",
          v.kbd,
        )}
      >
        /
      </kbd>
    </button>
  );
}

/**
 * Pressing "/" outside a field focuses the page's own search box (the
 * orders list); anywhere else it opens the popup.
 */
export function useSearchShortcut() {
  const setOpen = useOrderSearchStore((s) => s.setOpen);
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
      const box = [
        ...document.querySelectorAll<HTMLInputElement>(
          `[${SEARCH_ATTR}="page"]`,
        ),
      ].find((el) => el.offsetParent !== null);
      if (box) box.focus();
      else setOpen(true);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [setOpen]);
}

/**
 * The order search popup: orders matching the number, phone or name appear
 * as staff type. Full screen on phones, a centred panel on desktop. ↑/↓ and
 * Enter open a result; Enter with none picked opens the full list.
 */
export function OrderSearchDialog({ newOrders }: { newOrders: number }) {
  const open = useOrderSearchStore((s) => s.open);
  const setOpen = useOrderSearchStore((s) => s.setOpen);
  const router = useRouter();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const { data, isError, isFetching, enabled, settledQuery } =
    useOrderQuickSearch(query);

  const typed = query.trim();
  const rows = enabled && typed ? (data ?? []) : [];
  const settled = settledQuery === typed;

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setQuery("");
      setActive(-1);
    }
  }

  function go(href: string) {
    router.push(href);
    onOpenChange(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && rows.length) {
      e.preventDefault();
      setActive((i) => Math.min(rows.length - 1, i + 1));
    } else if (e.key === "ArrowUp" && rows.length) {
      e.preventDefault();
      setActive((i) => Math.max(-1, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const row = rows[active];
      if (row) go(`/admin/orders/${row.code}`);
      else if (typed) go(ordersSearchHref(typed));
    }
  }

  const listId = `${id}-results`;
  const optionId = (i: number) => `${id}-option-${i}`;
  const quickLink =
    "flex h-12 items-center gap-3 rounded-2xl border bg-card px-4 font-medium text-heading transition-colors hover:border-gold/60";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showClose={false}
        overlayClassName="backdrop-blur-sm"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          inputRef.current?.focus();
        }}
        className="inset-0 h-dvh max-h-none overflow-hidden rounded-none bg-card pb-[env(safe-area-inset-bottom)] lg:inset-x-auto lg:top-24 lg:bottom-auto lg:left-1/2 lg:h-auto lg:max-h-[min(38rem,calc(100dvh-8rem))] lg:w-[40rem] lg:-translate-x-1/2 lg:rounded-[20px] lg:pb-0"
      >
        <SheetTitle className="sr-only">{copy.label}</SheetTitle>

        <div className="flex items-center gap-2 border-b px-4 py-3 lg:px-5 lg:py-4">
          {isFetching ? (
            <Loader2
              className="size-5 shrink-0 animate-spin text-gold"
              aria-hidden
            />
          ) : (
            <Search
              className="size-5 shrink-0 text-muted-foreground"
              aria-hidden
            />
          )}
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-label={copy.label}
            aria-expanded={rows.length > 0}
            aria-controls={listId}
            aria-activedescendant={active >= 0 ? optionId(active) : undefined}
            aria-autocomplete="list"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(-1);
            }}
            onKeyDown={onKeyDown}
            enterKeyHint="search"
            autoComplete="off"
            maxLength={100}
            placeholder={copy.placeholder}
            className="h-10 min-w-0 flex-1 bg-transparent text-base text-heading outline-none placeholder:text-muted-foreground/80 lg:text-lg [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              aria-label={copy.clear}
              onClick={() => {
                setQuery("");
                setActive(-1);
                inputRef.current?.focus();
              }}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-heading"
            >
              <XCircle className="size-5" aria-hidden />
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-10 shrink-0 rounded-full px-3 font-medium text-heading hover:bg-muted lg:hidden"
          >
            {copy.cancel}
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-2 lg:p-3">
          {!typed ? (
            <div className="flex flex-col gap-3 p-2">
              <p className="text-sm text-muted-foreground">{copy.help}</p>
              <span className="pt-1 text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
                {copy.quick}
              </span>
              <Link
                href="/admin/orders?status=pending"
                onClick={() => onOpenChange(false)}
                className={quickLink}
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
                onClick={() => onOpenChange(false)}
                className={quickLink}
              >
                <Banknote className="size-5 text-stat-blue" aria-hidden />
                {copy.toVerify}
              </Link>
            </div>
          ) : isError ? (
            <p role="alert" className="p-3 text-sm text-destructive">
              {copy.error}
            </p>
          ) : !data ? (
            <ul aria-hidden className="flex flex-col gap-1">
              {[0, 1, 2].map((i) => (
                <li key={i} className="flex items-center gap-3 px-3 py-3">
                  <div className="flex flex-1 flex-col gap-2">
                    <div className="h-4 w-32 animate-pulse rounded-full bg-muted" />
                    <div className="h-3.5 w-48 animate-pulse rounded-full bg-muted" />
                  </div>
                  <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
                </li>
              ))}
            </ul>
          ) : (
            <>
              {rows.length > 0 ? (
                <ul
                  id={listId}
                  role="listbox"
                  aria-label={copy.results}
                  className="flex flex-col gap-0.5"
                >
                  {rows.map((row, i) => (
                    <li
                      key={row.id}
                      id={optionId(i)}
                      role="option"
                      aria-selected={i === active}
                    >
                      <Link
                        href={`/admin/orders/${row.code}`}
                        tabIndex={-1}
                        onClick={() => onOpenChange(false)}
                        onMouseEnter={() => setActive(i)}
                        className={cn(
                          "flex items-center justify-between gap-3 rounded-2xl px-3 py-3 transition-colors",
                          i === active ? "bg-muted" : "hover:bg-muted/60",
                        )}
                      >
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="font-display font-semibold text-heading">
                            {row.code}
                          </span>
                          <span className="truncate text-sm text-muted-foreground">
                            {row.customerName} • {formatLkPhone(row.phone)}
                          </span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1.5">
                          <span className="text-sm text-muted-foreground">
                            {formatDate(row.placedAt)}
                          </span>
                          <OrderStatusBadge status={row.status} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                settled && (
                  <p className="p-3 text-muted-foreground">
                    {fillMessage(copy.noResults, { query: typed })}
                  </p>
                )
              )}
              <Link
                href={ordersSearchHref(typed)}
                onClick={() => onOpenChange(false)}
                className="mt-1 flex items-center gap-2 rounded-2xl px-3 py-3 text-sm font-semibold text-heading hover:bg-muted/60"
              >
                <Search className="size-4 text-muted-foreground" aria-hidden />
                <span className="min-w-0 truncate">
                  {fillMessage(copy.seeAll, { query: typed })}
                </span>
                <ArrowRight className="ml-auto size-4 shrink-0" aria-hidden />
              </Link>
            </>
          )}
        </div>

        <div
          aria-hidden
          className="flex items-center gap-4 border-t px-5 py-2.5 text-xs text-muted-foreground max-lg:hidden"
        >
          {[
            ["↑↓", copy.keys.move],
            ["↵", copy.keys.open],
            ["esc", copy.keys.close],
          ].map(([key, label]) => (
            <span key={key} className="flex items-center gap-1.5">
              <kbd className="rounded-md border bg-muted px-1.5 font-sans leading-5">
                {key}
              </kbd>
              {label}
            </span>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
