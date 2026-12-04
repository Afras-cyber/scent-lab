import {
  Check,
  FileText,
  MessageCircle,
  RotateCcw,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { checkoutConfig, trackConfig, whatsappConfig } from "@/config";
import {
  FINAL_STATUSES,
  type OrderStatus,
  type TrackedOrder,
} from "@/features/track/schemas";
import { formatDateTime, formatLKR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fillMessage, waLink } from "@/lib/whatsapp/link";

import { OrderReviews } from "./order-reviews";

const copy = trackConfig;

const STEPS = [
  "pending",
  "confirmed",
  "packed",
  "dispatched",
  "delivered",
] as const satisfies readonly OrderStatus[];

/** When the order last reached `status`, if it did. */
function reachedAt(order: TrackedOrder, status: OrderStatus) {
  return order.events.findLast((e) => e.status === status)?.at;
}

/** A found order: status timeline, payment and items. */
export function TrackedOrderView({
  order,
  onTrackAnother,
}: {
  order: TrackedOrder;
  onTrackAnother: () => void;
}) {
  const closed = order.status === "cancelled" || order.status === "returned";
  const final = FINAL_STATUSES.includes(order.status);
  const current = STEPS.indexOf(order.status as (typeof STEPS)[number]);
  const paymentStatus =
    order.paymentMethod === "cod" && order.paymentStatus === "unpaid"
      ? copy.paymentStatuses.codUnpaid
      : copy.paymentStatuses[order.paymentStatus];

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-5 rounded-[20px] bg-brand-gradient px-6 py-8 text-brand-foreground sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <dl className="flex flex-wrap gap-x-10 gap-y-4">
            <div className="flex flex-col gap-1">
              <dt className="text-xs tracking-[0.12em] text-brand-foreground/70 uppercase">
                {copy.result.orderId}
              </dt>
              <dd className="text-2xl font-bold tracking-wide text-gold">
                {order.code}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs tracking-[0.12em] text-brand-foreground/70 uppercase">
                {copy.result.placed}
              </dt>
              <dd className="text-lg font-semibold">
                {formatDateTime(order.placedAt)}
              </dd>
            </div>
          </dl>
          <span
            className={cn(
              "rounded-full px-3 py-1 text-[11px] font-semibold tracking-[0.12em] uppercase",
              closed ? "bg-white/10" : "bg-gold text-brand-deep",
            )}
          >
            {copy.statuses[order.status]}
          </span>
        </div>
        {!final && (
          <p className="text-sm text-brand-foreground/70">{copy.result.live}</p>
        )}
      </section>

      <section className="flex flex-col gap-5 rounded-[20px] border bg-card p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{copy.result.timeline}</h2>
        {closed ? (
          <div className="flex gap-3 rounded-2xl bg-muted p-4 text-sm text-heading">
            {order.status === "cancelled" ? (
              <XCircle
                className="size-5 shrink-0 text-destructive"
                aria-hidden
              />
            ) : (
              <RotateCcw className="size-5 shrink-0" aria-hidden />
            )}
            <div className="flex flex-col gap-1">
              <p>
                {copy.closedNotes[order.status as "cancelled" | "returned"]}
              </p>
              {reachedAt(order, order.status) && (
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(reachedAt(order, order.status)!)}
                </p>
              )}
            </div>
          </div>
        ) : (
          <ol className="flex flex-col">
            {STEPS.map((step, i) => {
              const done = i <= current;
              const at = done ? reachedAt(order, step) : undefined;
              const last = i === STEPS.length - 1;
              return (
                <li
                  key={step}
                  aria-current={i === current ? "step" : undefined}
                  className="relative flex gap-4 pb-6 last:pb-0"
                >
                  {!last && (
                    <span
                      aria-hidden
                      className={cn(
                        "absolute top-8 bottom-0 left-[15px] w-0.5",
                        i < current ? "bg-gold" : "bg-border",
                      )}
                    />
                  )}
                  <span
                    className={cn(
                      "relative inline-flex size-8 shrink-0 items-center justify-center rounded-full border-2",
                      done
                        ? "border-gold bg-gold text-brand-deep"
                        : "border-border bg-card text-muted-foreground",
                      i === current && "ring-4 ring-gold/25",
                    )}
                  >
                    {done ? (
                      <Check className="size-4" aria-hidden />
                    ) : (
                      <span className="size-2 rounded-full bg-border" />
                    )}
                  </span>
                  <div className="flex flex-col pt-1">
                    <span
                      className={cn(
                        "font-semibold",
                        done ? "text-heading" : "text-muted-foreground",
                      )}
                    >
                      {copy.statuses[step]}
                    </span>
                    {at && (
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(at)}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-[20px] border bg-card p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{copy.result.details}</h2>
        <dl className="grid gap-3 rounded-2xl bg-muted p-4 text-sm sm:grid-cols-3">
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">
              {copy.result.payment}
            </dt>
            <dd className="font-semibold text-heading">
              {checkoutConfig.paymentOptions[order.paymentMethod].label}
              <span className="block text-xs font-normal text-muted-foreground">
                {paymentStatus}
              </span>
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">
              {copy.result.city}
            </dt>
            <dd className="font-semibold text-heading">
              {fillMessage(copy.deliveryMethods[order.deliveryMethod], {
                city: order.city,
              })}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">
              {copy.result.total}
            </dt>
            <dd className="font-semibold text-heading">
              {formatLKR(order.total)}
            </dd>
          </div>
        </dl>
        <h3 className="text-sm font-semibold text-heading">
          {copy.result.items}
        </h3>
        <ul className="-mt-2 divide-y">
          {order.items.map((item) => (
            <li
              key={`${item.name}-${item.label}`}
              className="flex items-baseline justify-between gap-4 py-3"
            >
              <span className="font-serif text-heading">{item.name}</span>
              <span className="shrink-0 text-sm text-muted-foreground">
                {item.label} × {item.quantity}
              </span>
            </li>
          ))}
        </ul>
        {(order.documents.invoice || order.documents.receipt) && (
          <>
            <h3 className="text-sm font-semibold text-heading">
              {copy.result.documents}
            </h3>
            <div className="-mt-1 flex flex-col gap-3 sm:flex-row">
              {(["invoice", "receipt"] as const).map(
                (kind) =>
                  order.documents[kind] && (
                    <Button
                      key={kind}
                      asChild
                      variant="outline"
                      className="sm:flex-1"
                    >
                      <a
                        href={order.documents[kind]}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <FileText aria-hidden />
                        {copy.result[kind]}
                      </a>
                    </Button>
                  ),
              )}
            </div>
          </>
        )}
      </section>

      {order.reviews.length > 0 && <OrderReviews items={order.reviews} />}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild variant="whatsapp" size="lg" className="sm:flex-1">
          <a
            href={waLink(
              fillMessage(whatsappConfig.messages.orderHelp, {
                orderCode: order.code,
              }),
            )}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle className="size-5" aria-hidden />
            {copy.result.help}
          </a>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="sm:flex-1"
          onClick={onTrackAnother}
        >
          {copy.result.another}
        </Button>
      </div>
    </div>
  );
}
