"use client";

import { Loader2, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { SEARCH_ATTR } from "@/components/admin/order-search-href";
import { adminConfig } from "@/config";
import type { OrderListParams } from "@/features/orders/schemas";

import { ordersHref } from "./orders-href";

const copy = adminConfig.orders.search;
const DEBOUNCE_MS = 300;

/**
 * The orders list's search box. The list follows as staff type (part of a
 * number, phone or name), keeping the status and payment filters; the URL
 * holds the search, so Back and refresh keep it.
 */
export function OrdersSearchBox({ params }: { params: OrderListParams }) {
  const router = useRouter();
  const [value, setValue] = useState(params.q ?? "");
  const [pending, startTransition] = useTransition();
  // The last search this box sent, so its own URL change doesn't reset what
  // staff are still typing.
  const sent = useRef(params.q ?? "");

  // The URL changed elsewhere (a tab, Clear, Back): show its search.
  useEffect(() => {
    const q = params.q ?? "";
    if (q !== sent.current) {
      sent.current = q;
      setValue(q);
    }
  }, [params.q]);

  useEffect(() => {
    const q = value.trim();
    if (q === sent.current) return;
    const timer = window.setTimeout(() => {
      sent.current = q;
      startTransition(() => {
        router.replace(ordersHref(params, { q: q || undefined }), {
          scroll: false,
        });
      });
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [value, params, router]);

  return (
    <form
      role="search"
      className="relative flex-1 sm:max-w-md"
      onSubmit={(e) => e.preventDefault()}
    >
      <label htmlFor="orders-q" className="sr-only">
        {copy.label}
      </label>
      {pending ? (
        <Loader2
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 animate-spin text-gold"
          aria-hidden
        />
      ) : (
        <Search
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
      )}
      <input
        id="orders-q"
        name="q"
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={copy.placeholder}
        maxLength={100}
        enterKeyHint="search"
        autoComplete="off"
        {...{ [SEARCH_ATTR]: "page" }}
        className="h-12 w-full rounded-full border border-input bg-card pr-12 pl-11 text-base text-heading outline-none placeholder:text-muted-foreground/80 focus-visible:border-gold focus-visible:ring-[3px] focus-visible:ring-ring/30 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label={copy.clear}
          onClick={() => setValue("")}
          className="absolute top-1/2 right-1.5 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-heading"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </form>
  );
}
