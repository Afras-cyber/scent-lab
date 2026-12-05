import {
  ArrowLeft,
  FileText,
  MessageCircle,
  Printer,
  Receipt,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { adminConfig, commerceConfig, whatsappConfig } from "@/config";
import type { AdminOrder } from "@/features/orders/admin-queries";
import { isClosed } from "@/features/orders/status";
import { formatDateTime, formatLKR } from "@/lib/format";
import { fillMessage, waCustomerLink } from "@/lib/whatsapp/link";

import { OrderStatusBadge, PaymentBadge } from "./order-badges";
import { OrderStatusForm } from "./order-status-form";
import { PaymentSlipDialog } from "./payment-slip-dialog";
import { RecordPaymentForm } from "./record-payment-form";

const copy = adminConfig.orders;
const detail = copy.detail;

function Card({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-[20px] border bg-card p-5 lg:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-serif text-lg font-semibold text-heading">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** The admin order page: what was bought, by whom, and what to do next. */
export function OrderDetail({ order }: { order: AdminOrder }) {
  const firstName = order.customer.name.split(" ")[0] ?? order.customer.name;
  const messages = whatsappConfig.messages;
  const days = commerceConfig.documentLinkDays;
  const whatsapp = [
    {
      label: detail.whatsapp.chat,
      icon: MessageCircle,
      text: fillMessage(messages.customerChat, {
        name: firstName,
        orderCode: order.code,
      }),
    },
    order.documents.invoice && {
      label: detail.whatsapp.invoice,
      icon: FileText,
      text: fillMessage(messages.invoice, {
        name: firstName,
        orderCode: order.code,
        total: formatLKR(order.total),
        url: order.documents.invoice,
        days,
      }),
    },
    order.documents.receipt && {
      label: detail.whatsapp.receipt,
      icon: Receipt,
      text: fillMessage(messages.receipt, {
        name: firstName,
        orderCode: order.code,
        url: order.documents.receipt,
        days,
      }),
    },
  ].filter((x) => !!x);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          href="/admin/orders"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-heading"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {detail.back}
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-semibold lg:text-4xl">
                {order.code}
              </h1>
              <OrderStatusBadge status={order.status} />
              <PaymentBadge status={order.paymentStatus} />
            </div>
            <p className="text-sm text-muted-foreground">
              {fillMessage(detail.placed, {
                date: formatDateTime(order.placedAt),
              })}{" "}
              · {copy.paymentMethods[order.paymentMethod]} ·{" "}
              {copy.deliveryMethods[order.deliveryMethod]}
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href={`/admin/orders/${order.code}/slip`}>
              <Printer aria-hidden />
              {detail.printSlip}
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-6">
          <Card title={detail.items}>
            <ul className="flex flex-col divide-y">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-4 py-3 first:pt-0"
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="font-medium text-heading">
                      {item.name}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {item.label}
                      {item.sku && ` · ${item.sku}`}
                    </span>
                  </div>
                  <div className="flex shrink-0 flex-col items-end text-sm tabular-nums">
                    <span className="font-semibold text-heading">
                      {formatLKR(item.lineTotal)}
                    </span>
                    <span className="text-muted-foreground">
                      {item.quantity} × {formatLKR(item.unitPrice)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="flex flex-col gap-2 border-t pt-4 text-sm tabular-nums">
              <Row label={detail.subtotal} value={formatLKR(order.subtotal)} />
              <Row
                label={detail.deliveryFee}
                value={
                  order.deliveryFee === 0
                    ? detail.free
                    : formatLKR(order.deliveryFee)
                }
              />
              <Row label={detail.total} value={formatLKR(order.total)} strong />
              {order.paid > 0 && (
                <Row label={detail.paid} value={formatLKR(order.paid)} />
              )}
              {order.balance > 0 && order.status !== "cancelled" && (
                <Row
                  label={detail.balance}
                  value={formatLKR(order.balance)}
                  strong
                />
              )}
            </dl>
          </Card>

          <Card title={detail.timeline}>
            <ol className="flex flex-col gap-4">
              {[...order.events].reverse().map((event, i) => (
                <li key={event.id} className="flex gap-3">
                  <span
                    className={
                      i === 0
                        ? "mt-1.5 size-2.5 shrink-0 rounded-full bg-gold"
                        : "mt-1.5 size-2.5 shrink-0 rounded-full bg-muted-foreground/30"
                    }
                    aria-hidden
                  />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm font-semibold text-heading">
                      {copy.statuses[event.status]}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(event.at)}
                      {event.by &&
                        ` · ${fillMessage(detail.by, { name: event.by })}`}
                    </span>
                    {event.note && (
                      <p className="text-sm break-words text-foreground">
                        {event.note}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card title={detail.payments}>
            {order.payments.length > 0 ? (
              <ul className="flex flex-col divide-y">
                {order.payments.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 flex-col">
                      <span className="text-sm font-medium text-heading">
                        {copy.paymentMethods[p.method]}
                        {p.reference && ` · ${p.reference}`}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(p.at)}
                        {p.by && ` · ${fillMessage(detail.by, { name: p.by })}`}
                      </span>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-heading tabular-nums">
                      {formatLKR(p.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                {detail.noPayments}
              </p>
            )}
          </Card>
        </div>

        {/* On phones the customer and the actions come first. */}
        <div className="flex flex-col gap-6 max-xl:order-first">
          <Card title={detail.customer}>
            <div className="flex flex-col gap-3 text-sm">
              <div className="flex flex-col">
                <span className="font-semibold text-heading">
                  {order.customer.name}
                </span>
                <a
                  href={`tel:${order.customer.phone}`}
                  className="w-fit text-gold-ink underline-offset-2 hover:underline"
                >
                  {order.customer.phone}
                </a>
                {order.customer.whatsapp !== order.customer.phone && (
                  <span className="text-muted-foreground">
                    {detail.whatsappNumber}:{" "}
                    <a
                      href={waCustomerLink(order.customer.whatsapp, "")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gold-ink underline-offset-2 hover:underline"
                    >
                      {order.customer.whatsapp}
                    </a>
                  </span>
                )}
                {order.customer.email && (
                  <a
                    href={`mailto:${order.customer.email}`}
                    className="w-fit break-all text-muted-foreground hover:underline"
                  >
                    {order.customer.email}
                  </a>
                )}
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {detail.delivery}
                </span>
                <span className="font-medium text-heading">
                  {copy.deliveryMethods[order.deliveryMethod]}
                </span>
                {order.deliveryMethod === "flash" && (
                  <span className="text-xs text-muted-foreground">
                    {detail.flashNote}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {detail.address}
                </span>
                <span className="break-words text-foreground">
                  {order.customer.address}
                  <br />
                  {order.customer.city}, {order.customer.district}
                </span>
              </div>
              {order.notes && (
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    {detail.notes}
                  </span>
                  <p className="rounded-2xl bg-muted px-3 py-2 break-words text-foreground">
                    {order.notes}
                  </p>
                </div>
              )}
            </div>
          </Card>

          <Card title={detail.status.title}>
            {isClosed(order.status) ? (
              <p className="text-sm text-muted-foreground">
                {detail.status.closed}
              </p>
            ) : (
              <OrderStatusForm
                key={order.status}
                orderId={order.id}
                status={order.status}
              />
            )}
          </Card>

          <Card title={detail.payment.title}>
            {order.slip ? (
              <PaymentSlipDialog orderCode={order.code} type={order.slip} />
            ) : (
              order.paymentMethod === "bank_transfer" && (
                <p className="text-sm text-muted-foreground">
                  {detail.payment.noSlip}
                </p>
              )
            )}
            {order.status === "cancelled" ? (
              <p className="text-sm text-muted-foreground">
                {detail.payment.cancelled}
              </p>
            ) : order.balance === 0 ? (
              <p className="text-sm text-muted-foreground">
                {detail.payment.paidInFull}
              </p>
            ) : (
              <RecordPaymentForm
                key={order.balance}
                orderId={order.id}
                balance={order.balance}
                method={order.paymentMethod}
              />
            )}
          </Card>
          <Card title={detail.whatsapp.title}>
            <div className="flex flex-wrap gap-2">
              {whatsapp.map(({ label, icon: Icon, text }, i) => (
                <Button
                  key={label}
                  asChild
                  variant={i === 0 ? "whatsapp" : "outline"}
                  size="sm"
                >
                  <a
                    href={waCustomerLink(order.customer.whatsapp, text)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon aria-hidden />
                    {label}
                  </a>
                </Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {detail.whatsapp.hint}
            </p>
            {(order.documents.invoice || order.documents.receipt) && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 border-t pt-4 text-sm">
                {order.documents.invoice && (
                  <a
                    href={order.documents.invoice}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gold-ink underline-offset-2 hover:underline"
                  >
                    {detail.documents.invoice}
                  </a>
                )}
                {order.documents.receipt && (
                  <a
                    href={order.documents.receipt}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gold-ink underline-offset-2 hover:underline"
                  >
                    {detail.documents.receipt}
                  </a>
                )}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt
        className={
          strong ? "font-semibold text-heading" : "text-muted-foreground"
        }
      >
        {label}
      </dt>
      <dd className={strong ? "font-semibold text-heading" : "text-foreground"}>
        {value}
      </dd>
    </div>
  );
}
