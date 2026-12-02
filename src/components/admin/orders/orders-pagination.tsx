import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { ORDERS_PER_PAGE } from "@/features/orders/admin-queries";
import type { OrderListParams } from "@/features/orders/schemas";
import { fillMessage } from "@/lib/whatsapp/link";

import { ordersHref } from "./orders-href";

const copy = adminConfig.orders.pagination;

export function OrdersPagination({
  params,
  total,
}: {
  params: OrderListParams;
  total: number;
}) {
  const pages = Math.max(1, Math.ceil(total / ORDERS_PER_PAGE));
  if (pages <= 1 && params.page === 1) return null;
  const from = Math.min(total, (params.page - 1) * ORDERS_PER_PAGE + 1);
  const to = Math.min(total, params.page * ORDERS_PER_PAGE);

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between gap-3"
    >
      <p className="text-sm text-muted-foreground tabular-nums">
        {fillMessage(copy.summary, { from, to, total })}
      </p>
      <div className="flex gap-2">
        {params.page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={ordersHref(params, { page: params.page - 1 })}>
              <ChevronLeft aria-hidden />
              {copy.previous}
            </Link>
          </Button>
        ) : null}
        {params.page < pages ? (
          <Button asChild variant="outline" size="sm">
            <Link href={ordersHref(params, { page: params.page + 1 })}>
              {copy.next}
              <ChevronRight aria-hidden />
            </Link>
          </Button>
        ) : null}
      </div>
    </nav>
  );
}
