import { ListSearchBox } from "@/components/admin/list-search-box";
import { SEARCH_ATTR } from "@/components/admin/order-search-href";
import { adminConfig } from "@/config";
import type { OrderListParams } from "@/features/orders/schemas";

import { ordersHref } from "./orders-href";

const copy = adminConfig.orders.search;

/**
 * The orders list's search box: part of a number, phone or name, keeping the
 * status and payment filters. The "/" shortcut focuses it.
 */
export function OrdersSearchBox({ params }: { params: OrderListParams }) {
  return (
    <ListSearchBox
      id="orders-q"
      q={params.q}
      href={ordersHref(params, { q: undefined })}
      label={copy.label}
      placeholder={copy.placeholder}
      clearLabel={copy.clear}
      inputProps={{ [SEARCH_ATTR]: "page" }}
    />
  );
}
