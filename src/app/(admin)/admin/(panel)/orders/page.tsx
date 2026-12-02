import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPagination } from "@/components/admin/pagination";
import { AutoRefresh } from "@/components/admin/orders/auto-refresh";
import { ordersHref } from "@/components/admin/orders/orders-href";
import { OrdersFilters } from "@/components/admin/orders/orders-filters";
import { OrdersTable } from "@/components/admin/orders/orders-table";
import { adminConfig } from "@/config";
import {
  getOrderCounts,
  listOrders,
  ORDERS_PER_PAGE,
} from "@/features/orders/admin-queries";
import { parseOrderListParams } from "@/features/orders/schemas";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.orders;

export const metadata: Metadata = { title: copy.title };

export default function AdminOrdersPage({
  searchParams,
}: PageProps<"/admin/orders">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold lg:text-4xl">{copy.title}</h1>
        <p className="text-muted-foreground">{copy.text}</p>
      </div>
      <Suspense fallback={<OrdersSkeleton />}>
        <Orders searchParams={searchParams} />
      </Suspense>
      <AutoRefresh />
    </div>
  );
}

// Filters are URL search params and the list is live, so it streams in.
async function Orders({
  searchParams,
}: {
  searchParams: PageProps<"/admin/orders">["searchParams"];
}) {
  await requireAdmin("orders");
  const params = parseOrderListParams(await searchParams);
  const [{ rows, total }, counts] = await Promise.all([
    listOrders(params),
    getOrderCounts(),
  ]);
  const filtered = Boolean(params.status || params.payment || params.q);

  return (
    <>
      <OrdersFilters params={params} counts={counts} />
      {rows.length > 0 ? (
        <OrdersTable rows={rows} />
      ) : (
        <p className="rounded-[20px] border border-dashed bg-card px-6 py-12 text-center text-muted-foreground">
          {filtered ? copy.emptyFiltered : copy.empty}
        </p>
      )}
      <AdminPagination
        page={params.page}
        total={total}
        perPage={ORDERS_PER_PAGE}
        hrefFor={(page) => ordersHref(params, { page })}
      />
    </>
  );
}

function OrdersSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-9 w-24 animate-pulse rounded-full bg-muted"
          />
        ))}
      </div>
      <div className="h-11 w-full max-w-md animate-pulse rounded-full bg-muted" />
      <div className="h-96 animate-pulse rounded-[20px] bg-muted" />
    </div>
  );
}
