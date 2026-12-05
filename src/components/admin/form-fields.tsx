"use client";

import type { ReactNode } from "react";
import type { FieldError } from "react-hook-form";

import { labelClass } from "@/components/admin/form-styles";
import { cn } from "@/lib/utils";

// Building blocks shared by the admin forms.

export function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-[20px] border bg-card p-4 lg:p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-heading">{title}</h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

export function Field({
  id,
  label,
  hint,
  error,
  children,
  className,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: FieldError;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      {error?.message ? (
        <p className="text-xs text-destructive">{error.message}</p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

export function Toggle({
  label,
  hint,
  ...input
}: { label: string; hint?: string } & React.ComponentProps<"input">) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="peer sr-only" {...input} />
      <span
        aria-hidden
        className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-muted-foreground/30 transition-colors peer-checked:bg-brand-deep peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/40 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
      />
      <span className="flex flex-col">
        <span className="text-sm font-semibold text-heading">{label}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );
}

/** Pill toggles for a list of values (collections, occasions, seasons, offer collections). */
export function Chips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string; muted?: boolean }[];
  value: T[];
  onChange: (value: T[]) => void;
  label: string;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className={cn(labelClass, "mb-2")}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() =>
                onChange(
                  on ? value.filter((v) => v !== o.value) : [...value, o.value],
                )
              }
              className={cn(
                "inline-flex h-9 items-center rounded-full px-4 text-sm transition-colors",
                on
                  ? "bg-brand-deep font-semibold text-brand-foreground"
                  : "border bg-card text-heading hover:bg-muted",
                o.muted && !on && "text-muted-foreground",
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
