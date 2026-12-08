"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { adminConfig } from "@/config";
import type { TopCustomer } from "@/features/customers/admin-queries";
import { formatLKR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const t = adminConfig.dashboard.topCustomers;

const PERIODS = ["month", "allTime"] as const;

/** The 5 best customers by delivered spend, this month or all time. */
export function TopCustomers({
  month,
  allTime,
}: {
  month: TopCustomer[];
  allTime: TopCustomer[];
}) {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>("month");
  const rows = period === "month" ? month : allTime;

  return (
    <section className="flex flex-col gap-4 rounded-[20px] border bg-card p-4 lg:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <h2 className="text-lg font-semibold lg:text-xl">{t.title}</h2>
          <p className="text-xs text-muted-foreground">{t.text}</p>
        </div>
        <Link
          href="/admin/customers"
          className="inline-flex shrink-0 items-center gap-1.5 font-display text-sm font-semibold text-heading hover:underline"
        >
          {t.viewAll}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      <div role="group" className="flex gap-1 rounded-full bg-muted p-1">
        {PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={period === p}
            onClick={() => setPeriod(p)}
            className={cn(
              "h-8 flex-1 rounded-full text-sm transition-colors",
              period === p
                ? "bg-card font-semibold text-heading shadow-sm"
                : "text-muted-foreground hover:text-heading",
            )}
          >
            {t[p]}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t.empty}</p>
      ) : (
        <ol className="flex flex-col divide-y">
          {rows.map((c, i) => (
            <li key={c.id}>
              <Link
                href={`/admin/customers/${c.id}`}
                className="flex items-center gap-3 py-2.5 hover:underline"
              >
                <span
                  className={cn(
                    "inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums",
                    i === 0
                      ? "bg-gold text-brand-deep"
                      : "bg-muted text-heading",
                  )}
                >
                  {i + 1}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium text-heading">
                    {c.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {fillMessage(
                      c.orders === 1 ? t.orders.one : t.orders.other,
                      {
                        count: c.orders,
                      },
                    )}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold text-heading tabular-nums">
                  {formatLKR(c.spend)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
