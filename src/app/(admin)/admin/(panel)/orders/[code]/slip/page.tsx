import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PackingSlip } from "@/components/admin/orders/packing-slip";
import { adminConfig } from "@/config";
import { getAdminOrder } from "@/features/orders/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";
import { normalizeOrderCode } from "@/lib/order-code";

export const metadata: Metadata = { title: adminConfig.orders.slip.title };

export default function PackingSlipPage({
  params,
}: PageProps<"/admin/orders/[code]/slip">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto h-[600px] max-w-2xl animate-pulse rounded-[20px] bg-muted" />
      }
    >
      <Slip params={params} />
    </Suspense>
  );
}

async function Slip({
  params,
}: {
  params: PageProps<"/admin/orders/[code]/slip">["params"];
}) {
  await requireAdmin("orders");
  const code = normalizeOrderCode(decodeURIComponent((await params).code));
  const order = code ? await getAdminOrder(code) : null;
  if (!order) notFound();
  return <PackingSlip order={order} />;
}
