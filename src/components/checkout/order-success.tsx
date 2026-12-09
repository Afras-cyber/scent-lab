import {
  ArrowRight,
  Box,
  CircleCheck,
  FileText,
  MessageCircle,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { checkoutConfig, whatsappConfig } from "@/config";
import type { OrderSummary } from "@/features/checkout/last-order";
import { formatLKR } from "@/lib/format";
import { fillMessage, waLink } from "@/lib/whatsapp/link";
import { buildOrderConfirmMessage } from "@/lib/whatsapp/order-message";

const copy = checkoutConfig.success;

/**
 * Order success page body. With `order` (this browser placed it) it shows the
 * items and totals and asks the customer to send the order to the shop on
 * WhatsApp (nothing is sent automatically). Without it, only the Order ID
 * from the URL and the next steps, so a guessed code reveals nothing.
 */
export function OrderSuccess({
  code,
  order,
}: {
  code: string;
  order: OrderSummary | null;
}) {
  const total = order ? formatLKR(order.total) : null;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <section className="flex flex-col items-center gap-4 rounded-[20px] bg-brand-gradient px-6 py-10 text-center text-brand-foreground sm:px-10">
        <span className="inline-flex size-16 items-center justify-center rounded-full bg-gold text-brand-deep">
          <CircleCheck className="size-8" aria-hidden />
        </span>
        <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-[0.12em] uppercase">
          {copy.eyebrow}
        </span>
        <h1 className="font-serif text-3xl font-semibold text-brand-foreground sm:text-4xl">
          {copy.title}
        </h1>
        <dl className="mt-2 flex flex-wrap justify-center gap-x-10 gap-y-4">
          <div className="flex flex-col gap-1">
            <dt className="text-xs tracking-[0.12em] text-brand-foreground/70 uppercase">
              {copy.orderId}
            </dt>
            <dd className="text-2xl font-bold tracking-wide text-gold">
              {code}
            </dd>
          </div>
          {order && (
            <div className="flex flex-col gap-1">
              <dt className="text-xs tracking-[0.12em] text-brand-foreground/70 uppercase">
                {copy.total}
              </dt>
              <dd className="text-2xl font-bold">{total}</dd>
            </div>
          )}
        </dl>
        <p className="max-w-md text-sm text-brand-foreground/80">
          {order ? copy.saveNote : copy.generic}
        </p>
      </section>

      {order && (
        <>
          <section className="flex flex-col items-center gap-4 rounded-[20px] border-2 border-whatsapp/40 bg-card p-5 text-center sm:p-7">
            <span className="rounded-full bg-whatsapp-soft px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-whatsapp uppercase">
              {copy.confirm.title}
            </span>
            <p className="max-w-md text-sm text-muted-foreground">
              {copy.confirm.text}
            </p>
            <Button
              asChild
              variant="whatsapp"
              size="lg"
              className="h-14 w-full text-base sm:w-auto sm:px-10"
            >
              <a
                href={waLink(buildOrderConfirmMessage(order))}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="size-5" aria-hidden />
                {copy.confirm.button}
              </a>
            </Button>
          </section>

          <section className="flex flex-col gap-4 rounded-[20px] border bg-card p-5 sm:p-6">
            <h2 className="text-lg font-semibold">{copy.items}</h2>
            <ul className="divide-y">
              {order.items.map((item) => (
                <li
                  key={`${item.name}-${item.label}`}
                  className="flex items-baseline justify-between gap-4 py-3"
                >
                  <span className="flex flex-col">
                    <span className="font-serif text-heading">{item.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {item.label} × {item.quantity}
                    </span>
                  </span>
                  <span className="font-semibold text-heading">
                    {formatLKR(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="flex flex-col gap-1.5 border-t pt-4 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <dt>{checkoutConfig.summary.subtotal}</dt>
                <dd className="font-semibold text-heading">
                  {formatLKR(order.subtotal)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 text-muted-foreground">
                <dt>{copy.delivery}</dt>
                <dd
                  className={
                    order.deliveryMethod === "flash"
                      ? "text-right text-muted-foreground"
                      : order.deliveryFee === 0
                        ? "font-semibold text-whatsapp"
                        : "font-semibold text-heading"
                  }
                >
                  {order.deliveryMethod === "flash"
                    ? copy.flash
                    : order.deliveryFee === 0
                      ? checkoutConfig.summary.free
                      : formatLKR(order.deliveryFee)}
                </dd>
              </div>
              {order.handlingFee > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <dt>{checkoutConfig.summary.handling}</dt>
                  <dd className="font-semibold text-heading">
                    {formatLKR(order.handlingFee)}
                  </dd>
                </div>
              )}
              <div className="flex items-baseline justify-between pt-1">
                <dt className="text-base font-bold text-heading">
                  {checkoutConfig.summary.total}
                </dt>
                <dd className="text-xl font-bold text-heading">{total}</dd>
              </div>
              {order.discount > 0 && (
                <div className="text-right text-sm font-semibold text-whatsapp">
                  <dt className="sr-only">
                    {checkoutConfig.summary.savingsLabel}
                  </dt>
                  <dd>
                    {fillMessage(checkoutConfig.summary.savings, {
                      amount: formatLKR(order.discount),
                    })}
                  </dd>
                </div>
              )}
              <div className="flex justify-between pt-1 text-muted-foreground">
                <dt>{copy.payment}</dt>
                <dd className="font-medium text-heading">
                  {checkoutConfig.paymentOptions[order.paymentMethod].label}
                </dd>
              </div>
            </dl>
            <Button asChild variant="outline">
              <a href={order.invoiceUrl}>
                <FileText aria-hidden />
                {copy.invoice}
              </a>
            </Button>
          </section>

          {order.paymentMethod === "bank_transfer" && (
            <p className="rounded-2xl bg-muted px-5 py-4 text-center text-sm text-heading">
              {copy.verifyNote}
            </p>
          )}
          {order.paymentMethod === "cod" && (
            <p className="rounded-2xl bg-muted px-5 py-4 text-center text-sm text-heading">
              {fillMessage(copy.codNote, { total: formatLKR(order.total) })}
            </p>
          )}
        </>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        {!order && (
          <Button asChild variant="whatsapp" size="lg" className="sm:flex-1">
            <a
              href={waLink(
                fillMessage(whatsappConfig.messages.orderHelp, {
                  orderCode: code,
                }),
              )}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="size-5" aria-hidden />
              {copy.help}
            </a>
          </Button>
        )}
        <Button asChild variant="outline" size="lg" className="sm:flex-1">
          <Link href={`/track-order?code=${encodeURIComponent(code)}`}>
            <Box aria-hidden />
            {copy.track}
          </Link>
        </Button>
      </div>
      <Link
        href="/shop"
        className="inline-flex items-center justify-center gap-1.5 self-center text-sm font-semibold text-gold-ink hover:underline"
      >
        {copy.continue}
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}
