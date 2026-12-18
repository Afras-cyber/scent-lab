import {
  ArrowLeft,
  Banknote,
  FileText,
  MessageCircle,
  Phone,
  Printer,
  Receipt,
  RefreshCw,
  Star,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { adminConfig, siteConfig, whatsappConfig } from "@/config";
import type { AdminOrder } from "@/features/orders/admin-queries";
import { isClosed } from "@/features/orders/status";
import { formatDateTime, formatLKR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { buildDocumentMessage } from "@/lib/whatsapp/document-message";
import { fillMessage, waCustomerLink } from "@/lib/whatsapp/link";

import { OrderStatusBadge, PaymentBadge } from "./order-badges";
import { OrderStatusForm } from "./order-status-form";
import { PaymentSlipDialog } from "./payment-slip-dialog";
import { RecordPaymentForm } from "./record-payment-form";
import { ReviewRequest } from "./review-request";

const copy = adminConfig.orders;
const detail = copy.detail;

function Card({
  title,
  children,
  action,
  id,
  className,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={cn(
        "flex scroll-mt-20 flex-col gap-3 rounded-[20px] border bg-card p-4 lg:p-5",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-heading">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** The admin order page: what was bought, by whom, and what to do next. */
export function OrderDetail({
  order,
  customerHref,
}: {
  order: AdminOrder;
  /** The customer's page, for roles that can open Customers. */
  customerHref?: string;
}) {
  const firstName = order.customer.name.split(" ")[0] ?? order.customer.name;
  const messages = whatsappConfig.messages;
  const chatText = fillMessage(messages.customerChat, {
    name: firstName,
    orderCode: order.code,
  });
  const whatsapp = [
    { label: detail.whatsapp.chat, icon: MessageCircle, text: chatText },
    ...(["invoice", "receipt"] as const).map((kind) => {
      const url = order.documents[kind];
      return (
        url && {
          label: detail.whatsapp[kind],
          icon: kind === "invoice" ? FileText : Receipt,
          text: buildDocumentMessage(kind, {
            name: firstName,
            code: order.code,
            placedAt: order.placedAt,
            paymentMethod: order.paymentMethod,
            paymentStatus: order.paymentStatus,
            total: order.total,
            paid: order.paid,
            balance: order.balance,
            paymentDates: order.payments.map((p) => p.at),
            url,
          }),
        }
      );
    }),
  ].filter((x) => !!x);
  const reviewHref =
    order.review &&
    waCustomerLink(
      order.customer.whatsapp,
      fillMessage(messages.reviewRequest, {
        name: firstName,
        orderCode: order.code,
        url: new URL(order.review.link, siteConfig.url).href,
      }),
    );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/admin/orders"
            className="inline-flex h-11 w-fit items-center gap-1.5 text-muted-foreground hover:text-heading sm:text-sm"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {detail.back}
          </Link>
          <Button asChild variant="outline">
            {/* A full page load, so the slip always arrives with its page CSS,
                fonts and logo. */}
            <a href={`/admin/orders/${order.code}/slip`}>
              <Printer aria-hidden />
              {detail.printSlip}
            </a>
          </Button>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="admin-page-title">{order.code}</h1>
            <OrderStatusBadge status={order.status} />
            <PaymentBadge status={order.paymentStatus} />
          </div>
          <p className="text-muted-foreground sm:text-sm">
            {fillMessage(detail.placed, {
              date: formatDateTime(order.placedAt),
            })}{" "}
            · {copy.paymentMethods[order.paymentMethod]} ·{" "}
            {copy.deliveryMethods[order.deliveryMethod]}
          </p>
        </div>
      </div>

      {order.review && reviewHref && (
        <ReviewRequest
          orderId={order.id}
          firstName={firstName}
          review={order.review}
          whatsappHref={reviewHref}
        />
      )}

      {/* Phones: the money first, before the actions. */}
      <Card title={detail.summary} className="xl:hidden">
        <dl className="flex flex-col gap-2 tabular-nums">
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
                  <div className="flex shrink-0 flex-col items-end tabular-nums sm:text-sm">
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
            <dl className="flex flex-col gap-2 border-t pt-4 tabular-nums sm:text-sm">
              <Row label={detail.subtotal} value={formatLKR(order.subtotal)} />
              <Row
                label={detail.deliveryFee}
                value={
                  order.deliveryFee === 0
                    ? detail.free
                    : formatLKR(order.deliveryFee)
                }
              />
              {order.handlingFee > 0 && (
                <Row
                  label={detail.handlingFee}
                  value={formatLKR(order.handlingFee)}
                />
              )}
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
                    <span className="font-semibold text-heading sm:text-sm">
                      {copy.statuses[event.status]}
                    </span>
                    <span className="text-sm text-muted-foreground sm:text-xs">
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
                      <span className="font-medium text-heading sm:text-sm">
                        {copy.paymentMethods[p.method]}
                        {p.reference && ` · ${p.reference}`}
                      </span>
                      <span className="text-sm text-muted-foreground sm:text-xs">
                        {formatDateTime(p.at)}
                        {p.by && ` · ${fillMessage(detail.by, { name: p.by })}`}
                      </span>
                    </div>
                    <span className="shrink-0 font-semibold text-heading tabular-nums sm:text-sm">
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

        {/* On phones the actions come first: status, payment, customer. */}
        <div className="flex flex-col gap-6 max-xl:order-first">
          <Card title={detail.customer} className="max-xl:order-3">
            <div className="flex flex-col gap-3 sm:text-sm">
              <div className="flex flex-col">
                {customerHref ? (
                  <Link
                    href={customerHref}
                    className="w-fit font-semibold text-heading underline-offset-2 hover:underline"
                  >
                    {order.customer.name}
                  </Link>
                ) : (
                  <span className="font-semibold text-heading">
                    {order.customer.name}
                  </span>
                )}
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
                <span className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  {detail.delivery}
                </span>
                <span className="font-medium text-heading">
                  {copy.deliveryMethods[order.deliveryMethod]}
                </span>
                {order.deliveryMethod === "flash" && (
                  <span className="text-sm text-muted-foreground">
                    {detail.flashNote}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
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
                  <span className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                    {detail.notes}
                  </span>
                  <p className="rounded-2xl bg-muted px-3 py-2 break-words text-foreground">
                    {order.notes}
                  </p>
                </div>
              )}
            </div>
          </Card>

          <Card
            id="status"
            title={detail.status.title}
            className="max-xl:order-1"
          >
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

          <Card
            id="payment"
            title={detail.payment.title}
            className="max-xl:order-2"
          >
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
          <Card title={detail.whatsapp.title} className="max-xl:order-4">
            <div className="flex flex-wrap gap-2">
              {whatsapp.map(({ label, icon: Icon, text }, i) => (
                <Button
                  key={label}
                  asChild
                  variant={i === 0 ? "whatsapp" : "outline"}
                  className="max-sm:w-full"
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
            <p className="text-sm text-muted-foreground">
              {detail.whatsapp.hint}
            </p>
            {(order.documents.invoice || order.documents.receipt) && (
              <div className="flex flex-wrap gap-x-5 gap-y-2 border-t pt-4 sm:text-sm">
                {order.documents.invoice && (
                  <a
                    href={order.documents.invoice}
                    className="text-gold-ink underline-offset-2 hover:underline"
                  >
                    {detail.documents.invoice}
                  </a>
                )}
                {order.documents.receipt && (
                  <a
                    href={order.documents.receipt}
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

      <ActionBar
        order={order}
        chatHref={waCustomerLink(order.customer.whatsapp, chatText)}
      />
    </div>
  );
}

/**
 * Phones: call, chat and the next job, fixed at the bottom in place of the
 * tab bar (`data-page-actions`, see globals.css). The next job jumps to its
 * card: the status while the order is open, else the payment.
 */
function ActionBar({
  order,
  chatHref,
}: {
  order: AdminOrder;
  chatHref: string;
}) {
  const bar = detail.bar;
  // A review request not sent yet comes first: it's the step people forget.
  const askReview =
    order.review && !order.review.requestedAt && !order.review.received;
  const next = askReview
    ? { href: "#review", label: bar.review, icon: Star }
    : !isClosed(order.status)
      ? { href: "#status", label: bar.status, icon: RefreshCw }
      : order.balance > 0 && order.status !== "cancelled"
        ? { href: "#payment", label: bar.payment, icon: Banknote }
        : null;
  const item =
    "flex h-11 items-center justify-center gap-2 rounded-full font-semibold";
  return (
    <nav
      aria-label={bar.label}
      data-page-actions
      className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t bg-card px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:hidden print:hidden"
    >
      <a
        href={`tel:${order.customer.phone}`}
        aria-label={bar.call}
        className={cn(item, "w-11 shrink-0 border text-heading")}
      >
        <Phone className="size-5" aria-hidden />
      </a>
      <a
        href={chatHref}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(item, "flex-1 bg-whatsapp px-3 text-white")}
      >
        <MessageCircle className="size-5" aria-hidden />
        {bar.whatsapp}
      </a>
      {next && (
        <a
          href={next.href}
          className={cn(
            item,
            "flex-[1.4] bg-primary px-3 text-primary-foreground",
          )}
        >
          <next.icon className="size-5" aria-hidden />
          {next.label}
        </a>
      )}
    </nav>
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
