import { StatusPill, type PillTone } from "@/components/admin/status-pill";
import { adminConfig, type DeliveryMethod } from "@/config";
import type { OrderStatus, PaymentStatus } from "@/features/orders/status";
import { cn } from "@/lib/utils";

const copy = adminConfig.orders;

const statusTone: Record<OrderStatus, PillTone> = {
  pending: "gold",
  confirmed: "neutral",
  packed: "neutral",
  dispatched: "green",
  delivered: "dark",
  cancelled: "red",
  returned: "red",
};

const paymentTone: Record<PaymentStatus, PillTone> = {
  unpaid: "neutral",
  awaiting_verification: "blue",
  paid: "green",
  refunded: "neutral",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <StatusPill tone={statusTone[status]}>{copy.statuses[status]}</StatusPill>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <StatusPill tone={paymentTone[status]}>
      {copy.paymentStatuses[status]}
    </StatusPill>
  );
}

/** Courier or Flash; Flash is gold, since staff hand it to a rider. */
export function DeliveryChip({ method }: { method: DeliveryMethod }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold",
        method === "flash"
          ? "bg-gold/15 text-gold-ink"
          : "bg-muted text-heading",
      )}
    >
      {copy.deliveryMethods[method]}
    </span>
  );
}
