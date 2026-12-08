import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { adminConfig, siteConfig } from "@/config";
import type { AdminOrder } from "@/features/orders/admin-queries";
import { formatDate, formatLKR } from "@/lib/format";

import { PrintButton } from "./print-button";

const copy = adminConfig.orders;

/**
 * Slip to pack with the parcel or hand to the courier: full address
 * and phone, what goes in the box, and how much to collect. Black on white,
 * so it prints the same in both themes.
 */
export function PackingSlip({ order }: { order: AdminOrder }) {
  const collect = order.status !== "cancelled" && order.balance > 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link
          href={`/admin/orders/${order.code}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-heading"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {order.code}
        </Link>
        <PrintButton label={copy.slip.print} />
      </div>

      <article className="mx-auto flex w-full max-w-2xl flex-col gap-6 rounded-[20px] border bg-white p-6 text-neutral-900 sm:p-8 print:max-w-none print:rounded-none print:border-0 print:p-0">
        <header className="flex items-start justify-between gap-4 border-b border-neutral-300 pb-4">
          <div className="flex flex-col">
            {/* eslint-disable-next-line @next/next/no-img-element -- prints; static SVG */}
            <img
              src={siteConfig.brand.logo.printLight}
              alt={siteConfig.legalName}
              width={1366}
              height={500}
              className="h-12 w-auto"
            />
            <span className="text-xs text-neutral-600">
              {siteConfig.documents.businessName} ·{" "}
              {siteConfig.contact.whatsapp.display}
            </span>
          </div>
          <div className="flex flex-col items-end text-right">
            <span className="text-xs tracking-wide text-neutral-600 uppercase">
              {copy.slip.title}
            </span>
            <span className="text-2xl font-bold">{order.code}</span>
            <span className="text-xs text-neutral-600">
              {formatDate(order.placedAt)}
            </span>
          </div>
        </header>

        <section className="flex flex-col gap-1">
          <span className="text-xs font-semibold tracking-wide text-neutral-600 uppercase">
            {copy.slip.deliverTo}
          </span>
          <span className="text-lg font-semibold">{order.customer.name}</span>
          <span className="text-lg">{order.customer.phone}</span>
          <span className="break-words">
            {order.customer.address}
            <br />
            {order.customer.city}, {order.customer.district}
          </span>
          {order.notes && (
            <p className="mt-2 border-l-2 border-neutral-400 pl-3 text-sm break-words text-neutral-700">
              {order.notes}
            </p>
          )}
        </section>

        <table className="w-full text-left text-sm">
          <thead className="border-y border-neutral-300 text-xs tracking-wide text-neutral-600 uppercase">
            <tr>
              <th scope="col" className="py-2 font-semibold">
                {copy.detail.items}
              </th>
              <th scope="col" className="w-16 py-2 text-right font-semibold">
                {copy.detail.qty}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {order.items.map((item) => (
              <tr key={item.id}>
                <td className="py-2">
                  <span className="font-medium">{item.name}</span>
                  <span className="text-neutral-600"> · {item.label}</span>
                  {item.sku && (
                    <span className="block text-xs text-neutral-500">
                      {item.sku}
                    </span>
                  )}
                </td>
                <td className="py-2 text-right text-base font-semibold tabular-nums">
                  {item.quantity}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {order.deliveryMethod === "flash" && (
          <p className="rounded-2xl border border-neutral-900 px-5 py-3 font-semibold">
            {copy.slip.flash}
          </p>
        )}

        <div className="flex items-center justify-between gap-4 rounded-2xl border-2 border-neutral-900 px-5 py-4">
          <span className="font-semibold">
            {collect ? copy.slip.collect : copy.slip.prepaid}
          </span>
          {collect && (
            <span className="text-2xl font-bold tabular-nums">
              {formatLKR(order.balance)}
            </span>
          )}
        </div>
      </article>
    </div>
  );
}
