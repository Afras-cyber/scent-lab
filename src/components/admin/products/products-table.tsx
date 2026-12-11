import Image from "next/image";
import Link from "next/link";

import { adminConfig } from "@/config";
import { productTypeLabel } from "@/features/catalog/product-type";
import type { AdminProductRow } from "@/features/products/admin-queries";
import { formatLKR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.products;

const badge =
  "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap";

function price(row: AdminProductRow) {
  if (row.minPrice === null || row.maxPrice === null) return copy.noPrice;
  return row.minPrice === row.maxPrice
    ? formatLKR(row.minPrice)
    : `${formatLKR(row.minPrice)} – ${formatLKR(row.maxPrice)}`;
}

function sizes(count: number) {
  return count === 1
    ? copy.sizes.one
    : fillMessage(copy.sizes.other, { count });
}

function StatusBadges({ row }: { row: AdminProductRow }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <span
        className={cn(
          badge,
          row.isActive
            ? "bg-whatsapp/15 text-whatsapp"
            : "bg-muted text-muted-foreground",
        )}
      >
        {row.isActive ? copy.active : copy.archived}
      </span>
      <span className={cn(badge, "bg-secondary text-secondary-foreground")}>
        {productTypeLabel(row.productType)}
      </span>
      {row.isFeatured && (
        <span className={cn(badge, "bg-gold/20 text-gold-ink")}>
          {copy.featured}
        </span>
      )}
    </div>
  );
}

function StockBadges({ row }: { row: AdminProductRow }) {
  return (
    <>
      {row.soldOut > 0 && (
        <span className={cn(badge, "bg-destructive/10 text-destructive")}>
          {copy.soldOut}
          {row.variantCount > 1 && ` · ${row.soldOut}`}
        </span>
      )}
      {row.lowStock > 0 && (
        <span className={cn(badge, "bg-gold/20 text-gold-ink")}>
          {copy.lowStock}
          {row.variantCount > 1 && ` · ${row.lowStock}`}
        </span>
      )}
    </>
  );
}

function StockCell({ row }: { row: AdminProductRow }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <span className="font-semibold text-heading tabular-nums">
        {row.stock}
      </span>
      <StockBadges row={row} />
    </div>
  );
}

function Thumb({ src, alt }: { src: string; alt: string }) {
  return (
    <Image
      src={src}
      alt={alt}
      width={48}
      height={48}
      className="size-12 shrink-0 rounded-xl bg-muted object-cover"
    />
  );
}

/** Products as a table on large screens, as cards below. */
export function ProductsTable({ rows }: { rows: AdminProductRow[] }) {
  return (
    <>
      <ul className="flex flex-col gap-3 lg:hidden">
        {rows.map((p) => (
          <li key={p.id}>
            <Link
              href={`/admin/products/${p.id}`}
              className="flex items-center gap-3 rounded-[20px] border bg-card p-3 transition-colors hover:border-gold/60"
            >
              <Thumb src={p.image} alt="" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-col">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate font-semibold text-heading">
                      {p.name}
                    </span>
                    <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                      {fillMessage(copy.inStock, { count: p.stock })}
                    </span>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {price(p)} · {sizes(p.variantCount)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadges row={p} />
                  <StockBadges row={p} />
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <div className="overflow-hidden rounded-[20px] border bg-card max-lg:hidden">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/50 text-xs tracking-wide text-muted-foreground uppercase">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">
                {copy.columns.product}
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                {copy.columns.price}
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                {copy.columns.stock}
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                {copy.columns.status}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((p) => (
              <tr
                key={p.id}
                className="relative transition-colors hover:bg-muted/40"
              >
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Thumb src={p.image} alt="" />
                    <div className="flex min-w-0 flex-col">
                      {/* The link covers the whole row. */}
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="truncate font-semibold text-heading after:absolute after:inset-0"
                      >
                        {p.name}
                      </Link>
                      <span className="truncate text-xs text-muted-foreground">
                        /{p.slug}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3 whitespace-nowrap">
                  <div className="font-medium text-heading tabular-nums">
                    {price(p)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {sizes(p.variantCount)}
                  </div>
                </td>
                <td className="px-5 py-3">
                  <StockCell row={p} />
                </td>
                <td className="px-5 py-3">
                  <StatusBadges row={p} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
