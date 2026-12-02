import { Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";

import { AdminPagination } from "@/components/admin/pagination";
import { ProductsTable } from "@/components/admin/products/products-table";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import {
  listAdminProducts,
  PRODUCTS_PER_PAGE,
} from "@/features/products/admin-queries";
import {
  parseProductListParams,
  type ProductListParams,
} from "@/features/products/schemas";
import { requireAdmin } from "@/lib/auth/guards";
import { cn } from "@/lib/utils";

const copy = adminConfig.products;

export const metadata: Metadata = { title: copy.title };

function productsHref(
  params: ProductListParams,
  change: Partial<ProductListParams>,
) {
  const next = { ...params, page: 1, ...change };
  const query = new URLSearchParams();
  if (next.status) query.set("status", next.status);
  if (next.q) query.set("q", next.q);
  if (next.page > 1) query.set("page", String(next.page));
  const qs = query.toString();
  return qs ? `/admin/products?${qs}` : "/admin/products";
}

export default function AdminProductsPage({
  searchParams,
}: PageProps<"/admin/products">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold lg:text-4xl">{copy.title}</h1>
          <p className="max-w-2xl text-muted-foreground">{copy.text}</p>
        </div>
        <Button asChild variant="gold">
          <Link href="/admin/products/new">
            <Plus aria-hidden />
            {copy.add}
          </Link>
        </Button>
      </div>
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-[20px] bg-muted" />
        }
      >
        <Products searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Products({
  searchParams,
}: {
  searchParams: PageProps<"/admin/products">["searchParams"];
}) {
  await requireAdmin("catalog");
  const params = parseProductListParams(await searchParams);
  const { rows, total } = await listAdminProducts(params);
  const tabs = [
    { status: undefined, label: copy.all },
    { status: "active" as const, label: copy.active },
    { status: "archived" as const, label: copy.archived },
  ];

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ul className="flex gap-2">
          {tabs.map((tab) => {
            const active = params.status === tab.status;
            return (
              <li key={tab.label}>
                <Link
                  href={productsHref(params, { status: tab.status })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center rounded-full px-4 text-sm whitespace-nowrap transition-colors",
                    active
                      ? "bg-brand-deep font-semibold text-brand-foreground"
                      : "border bg-card text-heading hover:bg-muted",
                  )}
                >
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <Form
          action="/admin/products"
          role="search"
          className="relative sm:w-80"
        >
          {params.status && (
            <input type="hidden" name="status" value={params.status} />
          )}
          <label htmlFor="products-q" className="sr-only">
            {copy.search.label}
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            key={params.q ?? ""}
            id="products-q"
            name="q"
            type="search"
            defaultValue={params.q}
            placeholder={copy.search.placeholder}
            maxLength={100}
            className="h-11 w-full rounded-full border border-input bg-card pr-4 pl-11 text-sm text-heading outline-none placeholder:text-muted-foreground/80 focus-visible:border-gold focus-visible:ring-[3px] focus-visible:ring-ring/30"
          />
        </Form>
      </div>
      {rows.length > 0 ? (
        <ProductsTable rows={rows} />
      ) : (
        <p className="rounded-[20px] border border-dashed bg-card px-6 py-12 text-center text-muted-foreground">
          {params.q || params.status ? copy.emptyFiltered : copy.empty}
        </p>
      )}
      <AdminPagination
        page={params.page}
        total={total}
        perPage={PRODUCTS_PER_PAGE}
        hrefFor={(page) => productsHref(params, { page })}
      />
    </>
  );
}
