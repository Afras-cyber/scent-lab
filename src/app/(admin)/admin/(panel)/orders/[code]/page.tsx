import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AutoRefresh } from "@/components/admin/orders/auto-refresh";
import { OrderDetail } from "@/components/admin/orders/order-detail";
import { getAdminOrder } from "@/features/orders/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";
import { canAccess } from "@/lib/auth/permissions";
import { normalizeOrderCode } from "@/lib/order-code";

export async function generateMetadata({
  params,
}: PageProps<"/admin/orders/[code]">): Promise<Metadata> {
  return { title: decodeURIComponent((await params).code).toUpperCase() };
}

export default function AdminOrderPage({
  params,
}: PageProps<"/admin/orders/[code]">) {
  return (
    <>
      <Suspense fallback={<OrderSkeleton />}>
        <Order params={params} />
      </Suspense>
      <AutoRefresh />
    </>
  );
}

async function Order({
  params,
}: {
  params: PageProps<"/admin/orders/[code]">["params"];
}) {
  const admin = await requireAdmin("orders");
  const code = normalizeOrderCode(decodeURIComponent((await params).code));
  const order = code ? await getAdminOrder(code) : null;
  if (!order) notFound();
  return (
    <OrderDetail
      order={order}
      customerHref={
        order.customer.id && canAccess(admin.role, "customers")
          ? `/admin/customers/${order.customer.id}`
          : undefined
      }
    />
  );
}

function OrderSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-4 w-24 animate-pulse rounded-full bg-muted" />
      <div className="h-10 w-72 animate-pulse rounded-full bg-muted" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="h-96 animate-pulse rounded-[20px] bg-muted" />
        <div className="h-96 animate-pulse rounded-[20px] bg-muted" />
      </div>
    </div>
  );
}
