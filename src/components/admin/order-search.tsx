"use client";

import {
  ArrowRight,
  Banknote,
  ChevronRight,
  Loader2,
  Package,
  Search,
  ShoppingBag,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { Highlight } from "@/components/search/highlight";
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
 * as staff type. A bottom sheet on phones, a centred panel on desktop. ↑/↓ and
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
  // Phones follow the storefront search sheet (beige rows, gold labels);
  // desktop keeps the compact panel.
  const quickLink =
    "flex h-[52px] items-center gap-3 rounded-2xl bg-muted px-4 text-[17px] font-medium text-heading transition-colors lg:h-12 lg:border lg:bg-card lg:text-base lg:hover:border-gold/60";
  const sectionLabel =
    "flex items-center gap-2 font-sans text-xs font-bold tracking-[0.14em] text-gold-ink uppercase lg:pt-1 lg:font-semibold lg:tracking-[0.18em] lg:text-muted-foreground";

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
        className="inset-x-0 top-auto bottom-0 h-[75dvh] max-h-none overflow-hidden rounded-t-[28px] bg-card lg:inset-x-auto lg:top-24 lg:bottom-auto lg:left-1/2 lg:h-auto lg:max-h-[min(28.5rem,calc((100dvh-8rem)*0.65))] lg:w-[40rem] lg:-translate-x-1/2 lg:rounded-[20px]"
      >
        <SheetTitle className="sr-only">{copy.label}</SheetTitle>
        <div
          aria-hidden
          className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-input lg:hidden"
        />

        <div className="flex shrink-0 items-center gap-3 px-5 pt-4 pb-3 lg:gap-2 lg:border-b lg:py-4">
          <div className="flex h-14 min-w-0 flex-1 items-center gap-3 rounded-2xl border-2 border-gold bg-background px-4 focus-within:ring-[3px] focus-within:ring-gold/25 lg:h-auto lg:gap-2 lg:rounded-none lg:border-0 lg:bg-transparent lg:px-0 lg:focus-within:ring-0">
            {isFetching ? (
              <Loader2
                className="size-5 shrink-0 animate-spin text-gold"
                aria-hidden
              />
            ) : (
              <Search
                className="size-5 shrink-0 text-gold-ink lg:text-muted-foreground"
                strokeWidth={2.25}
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
              className="h-full min-w-0 flex-1 bg-transparent text-[17px] font-medium text-heading outline-none placeholder:font-normal placeholder:text-muted-foreground/80 lg:h-10 lg:text-lg lg:font-normal [&::-webkit-search-cancel-button]:hidden"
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
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-muted-foreground/70 text-white transition-colors hover:bg-muted-foreground lg:size-10 lg:bg-transparent lg:text-muted-foreground lg:hover:bg-muted lg:hover:text-heading"
              >
                <X className="size-4 lg:hidden" strokeWidth={3} aria-hidden />
                <XCircle className="size-5 max-lg:hidden" aria-hidden />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="shrink-0 text-[17px] font-medium text-heading lg:hidden"
          >
            {copy.cancel}
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-2 pb-6 lg:p-3">
          {!typed ? (
            <div className="flex flex-col gap-3 lg:p-2">
              <p className="text-[15px] text-muted-foreground lg:text-sm">
                {copy.help}
              </p>
              <h3 className={cn(sectionLabel, "max-lg:pt-3")}>
                <Zap
                  className="size-4 lg:hidden"
                  strokeWidth={2.25}
                  aria-hidden
                />
                {copy.quick}
              </h3>
              <Link
                href="/admin/orders?status=pending"
                onClick={() => onOpenChange(false)}
                className={quickLink}
              >
                <ShoppingBag className="size-5 text-stat-amber" aria-hidden />
                <span className="min-w-0 flex-1 truncate">
                  {copy.newOrders}
                </span>
                {newOrders > 0 && (
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {newOrders}
                  </span>
                )}
                <ChevronRight
                  className="size-5 text-muted-foreground lg:hidden"
                  aria-hidden
                />
              </Link>
              <Link
                href="/admin/orders?payment=awaiting_verification"
                onClick={() => onOpenChange(false)}
                className={quickLink}
              >
                <Banknote className="size-5 text-stat-blue" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{copy.toVerify}</span>
                <ChevronRight
                  className="size-5 text-muted-foreground lg:hidden"
                  aria-hidden
                />
              </Link>
            </div>
          ) : isError ? (
            <p role="alert" className="p-3 text-sm text-destructive">
              {copy.error}
            </p>
          ) : !data ? (
            <ul aria-hidden className="flex flex-col gap-2.5 lg:gap-1">
              {[0, 1, 2].map((i) => (
                <li
                  key={i}
                  className="flex items-center gap-3 rounded-2xl bg-muted px-4 py-3.5 lg:bg-transparent lg:px-3 lg:py-3"
                >
                  <div className="flex flex-1 flex-col gap-2">
                    <div className="h-4 w-32 animate-pulse rounded-full bg-input/60 lg:bg-muted" />
                    <div className="h-3.5 w-48 animate-pulse rounded-full bg-input/60 lg:bg-muted" />
                  </div>
                  <div className="h-6 w-20 animate-pulse rounded-full bg-input/60 lg:bg-muted" />
                </li>
              ))}
            </ul>
          ) : (
            <>
              {rows.length > 0 ? (
                <div className="flex flex-col gap-3 lg:gap-0">
                  <h3 className={cn(sectionLabel, "lg:hidden")}>
                    <Package
                      className="size-4"
                      strokeWidth={2.25}
                      aria-hidden
                    />
                    {copy.results} ({rows.length})
                  </h3>
                  <ul
                    id={listId}
                    role="listbox"
                    aria-label={copy.results}
                    className="flex flex-col gap-2.5 lg:gap-0.5"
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
                          data-active={i === active}
                          className="flex items-center justify-between gap-3 rounded-2xl border-2 border-transparent bg-muted px-4 py-3 transition-colors data-[active=true]:border-gold data-[active=true]:bg-secondary lg:border-0 lg:bg-transparent lg:px-3 lg:hover:bg-muted/60 lg:data-[active=true]:bg-muted"
                        >
                          <span className="flex min-w-0 flex-col gap-0.5">
                            <span className="font-display font-semibold text-heading">
                              <Highlight text={row.code} query={typed} />
                            </span>
                            <span className="truncate text-sm text-muted-foreground">
                              <Highlight
                                text={row.customerName}
                                query={typed}
                              />{" "}
                              • {formatLkPhone(row.phone)}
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
                </div>
              ) : (
                settled && (
                  <>
                    <div className="flex flex-col items-center gap-4 py-6 text-center lg:hidden">
                      <span className="inline-flex size-[68px] items-center justify-center rounded-full bg-secondary text-heading">
                        <Search className="size-7" aria-hidden />
                      </span>
                      <h2 className="mt-1 font-display text-xl font-semibold break-words">
                        {fillMessage(copy.noResults, { query: typed })}
                      </h2>
                      <p className="text-[15px] text-muted-foreground">
                        {copy.help}
                      </p>
                    </div>
                    <p className="p-3 text-muted-foreground max-lg:hidden">
                      {fillMessage(copy.noResults, { query: typed })}
                    </p>
                  </>
                )
              )}
              <Link
                href={ordersSearchHref(typed)}
                onClick={() => onOpenChange(false)}
                className="mt-1 flex items-center gap-2 rounded-2xl px-3 py-3 text-sm font-semibold text-heading hover:bg-muted/60 max-lg:hidden"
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

        <div className="shrink-0 bg-muted px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
          <Link
            href={typed ? ordersSearchHref(typed) : "/admin/orders"}
            onClick={() => onOpenChange(false)}
            className="flex h-14 items-center justify-center gap-2.5 rounded-full bg-primary px-7 text-[17px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {typed ? copy.seeAllShort : copy.browse}
            <ArrowRight className="size-5" strokeWidth={2.25} aria-hidden />
          </Link>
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
