import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PackingSlip } from "@/components/admin/orders/packing-slip";
import { adminConfig } from "@/config";
import { getAdminOrder } from "@/features/orders/admin-queries";
import { parseSlipSize } from "@/features/orders/slip";
import { requireAdmin } from "@/lib/auth/guards";
import { normalizeOrderCode } from "@/lib/order-code";

export const metadata: Metadata = { title: adminConfig.orders.slip.title };

export default function PackingSlipPage({
  params,
  searchParams,
}: PageProps<"/admin/orders/[code]/slip">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto h-[600px] max-w-2xl animate-pulse rounded-[20px] bg-muted" />
      }
    >
      <Slip params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Slip({
  params,
  searchParams,
}: PageProps<"/admin/orders/[code]/slip">) {
  await requireAdmin("orders");
  const code = normalizeOrderCode(decodeURIComponent((await params).code));
  const order = code ? await getAdminOrder(code) : null;
  if (!order) notFound();
  // ?size=a6|a5 (default A5), ?view=list for the full item list.
  const query = await searchParams;
  return (
    <PackingSlip
      order={order}
      size={parseSlipSize(query.size)}
      view={query.view === "list" ? "list" : "slip"}
    />
  );
}
