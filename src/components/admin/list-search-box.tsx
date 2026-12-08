"use client";

import { Loader2, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

const DEBOUNCE_MS = 300;

/**
 * A list page's search box (orders, customers). The list follows as staff
 * type; the URL holds the search, so Back and refresh keep it. `href` is the
 * list with its other filters and page 1, without `q`.
 */
export function ListSearchBox({
  id,
  q,
  href,
  label,
  placeholder,
  clearLabel,
  inputProps,
}: {
  id: string;
  q: string | undefined;
  href: string;
  label: string;
  placeholder: string;
  clearLabel: string;
  inputProps?: Record<string, string>;
}) {
  const router = useRouter();
  const [value, setValue] = useState(q ?? "");
  const [pending, startTransition] = useTransition();
  // The last search this box sent, so its own URL change doesn't reset what
  // staff are still typing.
  const sent = useRef(q ?? "");

  // The URL changed elsewhere (a tab, Clear, Back): show its search.
  useEffect(() => {
    const current = q ?? "";
    if (current !== sent.current) {
      sent.current = current;
      setValue(current);
    }
  }, [q]);

  useEffect(() => {
    const next = value.trim();
    if (next === sent.current) return;
    const timer = window.setTimeout(() => {
      sent.current = next;
      const url = next
        ? `${href}${href.includes("?") ? "&" : "?"}q=${encodeURIComponent(next)}`
        : href;
      startTransition(() => {
        router.replace(url, { scroll: false });
      });
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [value, href, router]);

  return (
    <form
      role="search"
      className="relative flex-1 sm:max-w-md"
      onSubmit={(e) => e.preventDefault()}
    >
      <label htmlFor={id} className="sr-only">
        {label}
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
        id={id}
        name="q"
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        maxLength={100}
        enterKeyHint="search"
        autoComplete="off"
        {...inputProps}
        className="h-12 w-full rounded-full border border-input bg-card pr-12 pl-11 text-base text-heading outline-none placeholder:text-muted-foreground/80 focus-visible:border-gold focus-visible:ring-[3px] focus-visible:ring-ring/30 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => setValue("")}
          className="absolute top-1/2 right-1.5 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-heading"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </form>
  );
}
