import { adminConfig } from "@/config";
import type { OrderStatus, PaymentStatus } from "@/features/orders/status";
import { cn } from "@/lib/utils";

const copy = adminConfig.orders;

const badge =
  "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap";

const statusTone: Record<OrderStatus, string> = {
  pending: "bg-gold/20 text-gold-ink",
  confirmed: "bg-secondary text-secondary-foreground",
  packed: "bg-secondary text-secondary-foreground",
  dispatched: "bg-brand-deep text-brand-foreground",
  delivered: "bg-whatsapp/15 text-whatsapp",
  cancelled: "bg-destructive/10 text-destructive",
  returned: "bg-destructive/10 text-destructive",
};

const paymentTone: Record<PaymentStatus, string> = {
  unpaid: "bg-muted text-muted-foreground",
  awaiting_verification: "bg-gold/20 text-gold-ink",
  paid: "bg-whatsapp/15 text-whatsapp",
  refunded: "bg-muted text-muted-foreground",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={cn(badge, statusTone[status])}>
      {copy.statuses[status]}
    </span>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={cn(badge, paymentTone[status])}>
      {copy.paymentStatuses[status]}
    </span>
  );
}
