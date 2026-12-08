import { ArrowLeft, ChevronRight, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { z } from "zod";

import { CustomerNotesForm } from "@/components/admin/customers/customer-notes-form";
import { orderCountText } from "@/components/admin/customers/customers-table";
import {
  OrderStatusBadge,
  PaymentBadge,
} from "@/components/admin/orders/order-badges";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import {
  getAdminCustomer,
  listCustomerTags,
  type AdminCustomer,
} from "@/features/customers/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";
import { formatDate, formatDateTime, formatLKR } from "@/lib/format";
import { formatLkPhone } from "@/lib/phone";
import { fillMessage, waCustomerLink } from "@/lib/whatsapp/link";

const copy = adminConfig.customers;
const detail = copy.detail;

export const metadata: Metadata = { title: copy.title };

export default function AdminCustomerPage({
  params,
}: PageProps<"/admin/customers/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-6">
          <div className="h-10 w-72 animate-pulse rounded-full bg-muted" />
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-[20px] bg-muted"
              />
            ))}
          </div>
          <div className="h-96 animate-pulse rounded-[20px] bg-muted" />
        </div>
      }
    >
      <Customer params={params} />
    </Suspense>
  );
}

async function Customer({
  params,
}: {
  params: PageProps<"/admin/customers/[id]">["params"];
}) {
  await requireAdmin("customers");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const [customer, tags] = await Promise.all([
    getAdminCustomer(id.data),
    listCustomerTags(),
  ]);
  if (!customer) notFound();
  return <CustomerDetail customer={customer} knownTags={tags} />;
}

function notesChangeText(change: AdminCustomer["notesChange"]) {
  if (!change) return copy.notes.neverChanged;
  const date = formatDateTime(change.at);
  return change.by
    ? fillMessage(copy.notes.changed, { date, name: change.by })
    : fillMessage(copy.notes.changedNoName, { date });
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-[20px] border bg-card p-4">
      <span className="font-display text-2xl font-bold text-heading tabular-nums">
        {value}
      </span>
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}

function CustomerDetail({
  customer: c,
  knownTags,
}: {
  customer: AdminCustomer;
  knownTags: string[];
}) {
  const whatsapp = c.whatsapp ?? c.phone;
  const firstName = c.name.split(" ")[0] ?? c.name;
  const average = c.deliveredOrders
    ? Math.round(c.spend / c.deliveredOrders)
    : 0;

  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" className="-ml-3 w-fit">
        <Link href="/admin/customers">
          <ArrowLeft aria-hidden />
          {detail.back}
        </Link>
      </Button>
      <PageHeader
        title={c.name}
        text={`${fillMessage(detail.since, { date: formatDate(c.firstOrderAt) })} · ${fillMessage(detail.lastOrder, { date: formatDate(c.lastOrderAt) })}`}
        actions={
          <Button asChild variant="whatsapp">
            <a
              href={waCustomerLink(
                whatsapp,
                fillMessage(detail.chatMessage, { name: firstName }),
              )}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle aria-hidden />
              {detail.chat}
            </a>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label={detail.stats.spend} value={formatLKR(c.spend)} />
        <Stat label={detail.stats.delivered} value={c.deliveredOrders} />
        <Stat label={detail.stats.open} value={c.openOrders} />
        <Stat label={detail.stats.average} value={formatLKR(average)} />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="flex flex-col gap-3 rounded-[20px] border bg-card p-4 lg:p-5">
          <h2 className="text-lg font-semibold text-heading">
            {detail.orders}{" "}
            <span className="text-sm font-normal text-muted-foreground">
              {orderCountText(c.allOrders)}
            </span>
          </h2>
          {c.orders.length > 0 ? (
            <ul className="-mx-4 divide-y border-t lg:-mx-5">
              {c.orders.map((o) => (
                <li key={o.id}>
                  <Link
                    href={`/admin/orders/${o.code}`}
                    className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40 lg:px-5"
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="font-display font-semibold text-heading">
                        {o.code}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(o.placedAt)} ·{" "}
                        {fillMessage(
                          o.itemCount === 1
                            ? adminConfig.orders.itemCount.one
                            : adminConfig.orders.itemCount.other,
                          { count: o.itemCount },
                        )}
                      </span>
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      <span className="font-semibold text-heading tabular-nums">
                        {formatLKR(o.total)}
                      </span>
                      <span className="flex flex-wrap justify-end gap-1">
                        <OrderStatusBadge status={o.status} />
                        <PaymentBadge status={o.paymentStatus} />
                      </span>
                    </span>
                    <ChevronRight
                      className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{detail.noOrders}</p>
          )}
        </section>

        <div className="flex flex-col gap-6 max-xl:order-first">
          <section className="flex flex-col gap-3 rounded-[20px] border bg-card p-4 lg:p-5">
            <h2 className="text-lg font-semibold text-heading">
              {detail.contact}
            </h2>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">{detail.phone}</dt>
              <dd>
                <a
                  href={`tel:${c.phone}`}
                  className="text-gold-ink tabular-nums underline-offset-2 hover:underline"
                >
                  {formatLkPhone(c.phone)}
                </a>
              </dd>
              {c.whatsapp && c.whatsapp !== c.phone && (
                <>
                  <dt className="text-muted-foreground">{detail.whatsapp}</dt>
                  <dd className="tabular-nums">{formatLkPhone(c.whatsapp)}</dd>
                </>
              )}
              {c.email && (
                <>
                  <dt className="text-muted-foreground">{detail.email}</dt>
                  <dd className="break-all">
                    <a href={`mailto:${c.email}`} className="hover:underline">
                      {c.email}
                    </a>
                  </dd>
                </>
              )}
              <dt className="text-muted-foreground">{detail.address}</dt>
              <dd>
                {c.addressLine}
                <br />
                {c.city}, {c.district}
              </dd>
            </dl>
          </section>

          <CustomerNotesForm
            customerId={c.id}
            defaultValues={{ notes: c.notes, tags: c.tags }}
            knownTags={knownTags}
            change={notesChangeText(c.notesChange)}
          />
        </div>
      </div>
    </div>
  );
}
