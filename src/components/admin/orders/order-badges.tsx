import { StatusPill, type PillTone } from "@/components/admin/status-pill";
import { adminConfig } from "@/config";
import type { OrderStatus, PaymentStatus } from "@/features/orders/status";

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
