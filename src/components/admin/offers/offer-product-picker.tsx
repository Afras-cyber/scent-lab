"use client";

import { Check, Search } from "lucide-react";
import { useId, useState } from "react";

import { inputClass, labelClass } from "@/components/admin/form-styles";
import { adminConfig } from "@/config";
import type { OfferProductOption } from "@/features/offers/schemas";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const form = adminConfig.offers.form;

/** A searchable checklist of products, picked ones first. */
export function OfferProductPicker({
  products,
  value,
  onChange,
  error,
}: {
  products: readonly OfferProductOption[];
  value: string[];
  onChange: (value: string[]) => void;
  error?: string;
}) {
  const id = useId();
  const [query, setQuery] = useState("");
  // Picked products move to the top only when the list first shows, so rows
  // don't jump while ticking.
  const [initial] = useState(() => new Set(value));

  const needle = query.trim().toLowerCase();
  const shown = products
    .filter((p) => !needle || p.name.toLowerCase().includes(needle))
    .sort((a, b) => Number(initial.has(b.id)) - Number(initial.has(a.id)));
  const count = value.length;

  const toggle = (productId: string) =>
    onChange(
      value.includes(productId)
        ? value.filter((v) => v !== productId)
        : [...value, productId],
    );

  return (
    <fieldset className="flex flex-col gap-2">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <legend className={labelClass}>{form.products}</legend>
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {fillMessage(count === 1 ? form.picked.one : form.picked.other, {
            count,
          })}
        </span>
      </div>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          id={`${id}-search`}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={form.searchProducts}
          aria-label={form.searchProducts}
          className={cn(inputClass, "pl-10")}
        />
      </div>
      <ul
        className={cn(
          "flex max-h-80 flex-col divide-y overflow-y-auto rounded-2xl border",
          error && "border-destructive",
        )}
      >
        {shown.length === 0 && (
          <li className="px-4 py-6 text-center text-sm text-muted-foreground">
            {form.noProducts}
          </li>
        )}
        {shown.map((p) => {
          const on = value.includes(p.id);
          return (
            <li key={p.id}>
              <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/50">
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => toggle(p.id)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/40",
                    on &&
                      "border-brand-deep bg-brand-deep text-brand-foreground",
                  )}
                >
                  {on && <Check className="size-3.5" strokeWidth={3} />}
                </span>
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate text-sm",
                    p.isActive ? "text-heading" : "text-muted-foreground",
                  )}
                >
                  {p.name}
                  {!p.isActive && ` (${form.archivedProduct})`}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </fieldset>
  );
}
