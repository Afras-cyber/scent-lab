import { ArrowLeft, ListChecks, TriangleAlert } from "lucide-react";
import Link from "next/link";

import { QrSvg } from "@/components/common/qr-svg";
import { Button } from "@/components/ui/button";
import { adminConfig, siteConfig } from "@/config";
import type { AdminOrder } from "@/features/orders/admin-queries";
import {
  SLIP_SIZES,
  slipItems,
  textStep,
  type SlipSize,
} from "@/features/orders/slip";
import { formatDate, formatLKR } from "@/lib/format";
import { formatLkPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

import { PrintButton } from "./print-button";
import { SlipFrame, SlipReadyProvider } from "./slip-frame";

const copy = adminConfig.orders.slip;

type Money = keyof typeof copy.money;
type Item = AdminOrder["items"][number];

/**
 * Text sizes per paper. Long names and addresses step down (`textStep`)
 * instead of being cut; the customer note is cut after a few lines.
 */
const STYLE = {
  a6: {
    base: "text-[7.5pt]",
    small: "text-[6.5pt]",
    label: "text-[6pt]",
    logo: "h-[7mm]",
    code: "text-[13pt]",
    boxTitle: "text-[7.5pt]",
    amount: "text-[16pt]",
    name: ["text-[10pt]", "text-[9pt]", "text-[8pt]"],
    phone: "text-[10pt]",
    address: ["text-[8.5pt]", "text-[7.5pt]", "text-[7pt]"],
    qr: "size-[18mm]",
    qrCol: "w-[20mm]",
    note: "line-clamp-2",
    qty: "text-[9pt]",
    gap: "gap-[2.5mm]",
    pad: "px-[3mm] py-[2mm]",
    cell: "py-[1.2mm]",
  },
  a5: {
    base: "text-[9pt]",
    small: "text-[7.5pt]",
    label: "text-[7pt]",
    logo: "h-[9mm]",
    code: "text-[18pt]",
    boxTitle: "text-[8pt]",
    amount: "text-[20pt]",
    name: ["text-[12pt]", "text-[10.5pt]", "text-[9.5pt]"],
    phone: "text-[12pt]",
    address: ["text-[10pt]", "text-[9pt]", "text-[8pt]"],
    qr: "size-[24mm]",
    qrCol: "w-[28mm]",
    note: "line-clamp-3",
    qty: "text-[10.5pt]",
    gap: "gap-[3.5mm]",
    pad: "px-[4mm] py-[3mm]",
    cell: "py-[1.6mm]",
  },
} as const;

/**
 * The paper: `@page` size and margins, and the sheet at that size on screen.
 * In print the slip is exactly the printable area and cuts off anything
 * taller, so it never runs onto a second page. The item list may.
 */
function pageCss(size: SlipSize, list: boolean) {
  const { width, height, margin } = SLIP_SIZES[size];
  // Millimetres, not names: Chrome doesn't know "A6" in @page.
  return `@page { size: ${width}mm ${height}mm; margin: ${margin}mm; }
.slip-sheet { width: ${width}mm; ${list ? "min-height" : "height"}: ${height}mm; padding: ${margin}mm; overflow: hidden; }
@media print {
  .slip-sheet { zoom: 1 !important; width: auto; padding: 0; ${list ? "min-height: 0; overflow: visible;" : `height: ${height - margin * 2}mm;`} }
}`;
}

function plural(forms: { one: string; other: string }, count: number) {
  return count === 1 ? forms.one : fillMessage(forms.other, { count });
}

/** Which money box the courier sees, from the order's payment state. */
function moneyCase(order: AdminOrder): Money {
  if (order.status === "cancelled") return "cancelled";
  if (order.balance === 0) return "paid";
  return order.paymentMethod === "cod" ? "cod" : "bankPending";
}

const backClass =
  "inline-flex h-11 items-center gap-1.5 text-muted-foreground hover:text-heading sm:text-sm";

const slipHref = (code: string, size: SlipSize, view?: "list") =>
  `/admin/orders/${code}/slip?size=${size}${view ? `&view=${view}` : ""}`;

/**
 * The packing slip pasted on the parcel, on A6 or A5, always one sheet: the
 * money box first (collect how much, or nothing), the address, a Track Order
 * QR code and the first items. Bigger orders get "+ N more" and a separate
 * full item list (`view="list"`). Black outlines only, to save toner; no
 * prices except what to collect. HTML rather than PDF, so Sinhala and Tamil
 * names and addresses print too.
 */
export function PackingSlip({
  order,
  size,
  view,
}: {
  order: AdminOrder;
  size: SlipSize;
  view: "slip" | "list";
}) {
  const money = moneyCase(order);
  const items = slipItems(order.items, SLIP_SIZES[size].maxRows);
  const list = view === "list";
  const warning =
    money === "cancelled"
      ? copy.warnings.cancelled
      : money === "bankPending"
        ? copy.warnings.bankPending
        : null;

  // Links that change the paper or view are plain <a>: a full load brings
  // the new page CSS with the page, never a half-swapped slip.
  return (
    <SlipReadyProvider>
      <div className="flex flex-col gap-5">
        <style>{pageCss(size, list)}</style>

        <div className="flex flex-col gap-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {list ? (
              <a href={slipHref(order.code, size)} className={backClass}>
                <ArrowLeft className="size-4" aria-hidden />
                {copy.backToSlip}
              </a>
            ) : (
              <Link href={`/admin/orders/${order.code}`} className={backClass}>
                <ArrowLeft className="size-4" aria-hidden />
                {order.code}
              </Link>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label={copy.paperSize}
                className="inline-flex rounded-full border bg-card p-1"
              >
                {(Object.keys(SLIP_SIZES) as SlipSize[]).map((s) => (
                  <a
                    key={s}
                    href={slipHref(order.code, s, list ? "list" : undefined)}
                    aria-current={s === size ? "true" : undefined}
                    className={cn(
                      "inline-flex h-9 min-w-14 items-center justify-center rounded-full px-4 text-sm font-semibold",
                      s === size
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-heading",
                    )}
                  >
                    {SLIP_SIZES[s].label}
                  </a>
                ))}
              </div>
              {!list && items.more && (
                <Button asChild variant="outline">
                  <a href={slipHref(order.code, size, "list")}>
                    <ListChecks aria-hidden />
                    {copy.printList}
                  </a>
                </Button>
              )}
              <PrintButton
                label={list ? copy.printList : copy.print}
                waitLabel={copy.loading.printWait}
              />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            {fillMessage(copy.printHint, { size: SLIP_SIZES[size].label })}
          </p>
          {warning && !list && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {warning}
            </p>
          )}
        </div>

        <SlipFrame
          size={size}
          widthMm={SLIP_SIZES[size].width}
          switchHref={slipHref(order.code, "a5")}
          check={!list}
        >
          {list ? (
            <ItemList order={order} size={size} />
          ) : size === "a6" ? (
            <SlipA6 order={order} money={money} totals={items.totals} />
          ) : (
            <Slip order={order} size={size} money={money} items={items} />
          )}
        </SlipFrame>
      </div>
    </SlipReadyProvider>
  );
}

function Slip({
  order,
  size,
  money,
  items,
}: {
  order: AdminOrder;
  size: SlipSize;
  money: Money;
  items: ReturnType<typeof slipItems<Item>>;
}) {
  const t = STYLE[size];
  const box = copy.money[money];
  const phone = formatLkPhone(order.customer.phone);
  const whatsapp = formatLkPhone(order.customer.whatsapp);
  const trackUrl = `${siteConfig.url}/track-order?code=${encodeURIComponent(order.code)}`;
  const addressSize =
    t.address[
      textStep(`${order.customer.address} ${order.customer.city}`, [90, 160])
    ];

  return (
    <article className={cn("flex h-full flex-col leading-snug", t.base, t.gap)}>
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-black pb-[2mm]">
        <div className="flex flex-col gap-[0.5mm]">
          {/* eslint-disable-next-line @next/next/no-img-element -- prints; static SVG */}
          <img
            src={siteConfig.brand.logo.printLight}
            alt={siteConfig.legalName}
            width={1366}
            height={500}
            // Solid black: no gold ink, and it stays sharp on any printer.
            className={cn("w-auto self-start brightness-0", t.logo)}
          />
          <span className={cn("whitespace-nowrap", t.small)}>
            {copy.whatsapp} {siteConfig.contact.whatsapp.display}
          </span>
          <span className={t.small}>{siteConfig.domain}</span>
        </div>
        <div className="flex flex-col items-end text-right">
          <span
            className={cn("font-semibold tracking-[0.15em] uppercase", t.label)}
          >
            {copy.title}
          </span>
          <span
            className={cn(
              "font-display leading-tight font-bold whitespace-nowrap tabular-nums",
              t.code,
            )}
          >
            {order.code}
          </span>
          <span className={t.small}>{formatDate(order.placedAt)}</span>
        </div>
      </header>

      <section
        aria-label={box.title}
        className={cn(
          "flex shrink-0 items-center justify-between gap-3 rounded-[2mm] border-[2pt] border-black",
          t.pad,
        )}
      >
        <div className="flex flex-col">
          <span
            className={cn("font-bold tracking-[0.15em] uppercase", t.label)}
          >
            {box.title}
          </span>
          <span className={cn("font-bold uppercase", t.boxTitle)}>
            {box.label}
          </span>
        </div>
        {money === "cod" && (
          <span className={cn("leading-none font-bold tabular-nums", t.amount)}>
            {formatLKR(order.balance)}
          </span>
        )}
      </section>

      {order.deliveryMethod === "flash" && money !== "cancelled" && (
        <p className="shrink-0 rounded-[2mm] border border-black px-[3mm] py-[1.5mm]">
          <span className="font-bold uppercase">{copy.flash.title}</span> ·{" "}
          {copy.flash.label}
        </p>
      )}

      <div className="flex shrink-0 items-stretch gap-[3mm]">
        <section
          className={cn(
            "flex min-w-0 flex-1 flex-col gap-[0.3mm] rounded-[2mm] border border-black",
            t.pad,
          )}
        >
          <span
            className={cn("font-semibold tracking-[0.15em] uppercase", t.label)}
          >
            {copy.deliverTo}
          </span>
          <span
            className={cn(
              "leading-tight font-bold break-words",
              t.name[textStep(order.customer.name, [28, 40])],
            )}
          >
            {order.customer.name}
          </span>
          <span className={cn("leading-tight font-bold tabular-nums", t.phone)}>
            {phone}
          </span>
          {whatsapp !== phone && (
            <span className="tabular-nums">
              {copy.whatsapp} {whatsapp}
            </span>
          )}
          <span
            className={cn(
              "mt-[0.8mm] break-words whitespace-pre-line",
              addressSize,
            )}
          >
            {order.customer.address}
          </span>
          <span className={cn("font-semibold", addressSize)}>
            {order.customer.city},{" "}
            <span className="uppercase">{order.customer.district}</span>
          </span>
        </section>
        <div
          className={cn(
            "flex shrink-0 flex-col items-center justify-center gap-[1mm] text-center",
            t.qrCol,
          )}
        >
          <QrSvg value={trackUrl} label={copy.qrCaption} className={t.qr} />
          <span className={cn("leading-tight", t.label)}>{copy.qrCaption}</span>
        </div>
      </div>

      <p className={cn("shrink-0", t.small)}>
        <span className="font-semibold tracking-[0.12em] uppercase">
          {copy.from}
        </span>{" "}
        {siteConfig.documents.businessName} · {copy.whatsapp}{" "}
        {siteConfig.contact.whatsapp.display}
      </p>

      {order.notes && (
        <div className="shrink-0 border-l-[2pt] border-black pl-[2.5mm]">
          <span
            className={cn(
              "block font-semibold tracking-[0.12em] uppercase",
              t.label,
            )}
          >
            {copy.note}
          </span>
          <p className={cn("break-words", t.note)}>{order.notes}</p>
        </div>
      )}

      <ItemsTable
        items={items.shown}
        size={size}
        showSku={size === "a5"}
        caption={fillMessage(copy.items, {
          lines: plural(copy.lines, items.totals.lines),
          pieces: plural(copy.pieces, items.totals.pieces),
        })}
        more={
          items.more &&
          fillMessage(copy.more, {
            lines: items.more.lines,
            pieces: plural(copy.pieces, items.more.pieces),
          })
        }
      />

      <div className="mt-auto flex shrink-0 flex-col gap-[2mm]">
        <SignLines size={size} />
        <footer className="flex flex-col gap-[0.3mm] border-t border-black pt-[1.5mm] text-center">
          <span className="font-serif italic">{copy.thanks}</span>
          <span className={t.small}>
            {fillMessage(copy.questions, {
              whatsapp: siteConfig.contact.whatsapp.display,
              site: siteConfig.domain,
            })}
          </span>
        </footer>
      </div>
    </article>
  );
}

/**
 * The A6 label as a courier waybill: one frame filling the sheet, split by
 * ruled lines into cells, so every part has a fixed place. Shop and order on
 * top, the address in the big cell that takes the spare height, money and
 * item count, then note / sender / Packed by beside the Track Order QR. No
 * item rows: they print on the full list.
 */
function SlipA6({
  order,
  money,
  totals,
}: {
  order: AdminOrder;
  money: Money;
  totals: { lines: number; pieces: number };
}) {
  const box = copy.money[money];
  const phone = formatLkPhone(order.customer.phone);
  const whatsapp = formatLkPhone(order.customer.whatsapp);
  const trackUrl = `${siteConfig.url}/track-order?code=${encodeURIComponent(order.code)}`;
  const addressSize = (
    ["text-[11pt]", "text-[9.5pt]", "text-[8.5pt]"] as const
  )[textStep(`${order.customer.address} ${order.customer.city}`, [90, 160])];
  const nameSize = (["text-[14pt]", "text-[12pt]", "text-[10.5pt]"] as const)[
    textStep(order.customer.name, [24, 36])
  ];
  const label = "text-[6pt] font-semibold tracking-[0.15em] uppercase";
  // Inner rules: one side each, 0.75 pt.
  const rule = "border-black";
  const cell = "px-[2.5mm] py-[1.8mm]";

  return (
    <article className="grid h-full grid-cols-[1fr_26mm] grid-rows-[auto_1fr_auto_auto] border-[1.5pt] border-black text-[8pt] leading-snug">
      {/* Row 1: shop and order. */}
      <header
        className={cn(
          "col-span-2 grid grid-cols-[1fr_36mm] border-b-[0.75pt]",
          rule,
        )}
      >
        <div className={cn("flex flex-col justify-center gap-[0.6mm]", cell)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- prints; static SVG */}
          <img
            src={siteConfig.brand.logo.printLight}
            alt={siteConfig.legalName}
            width={1366}
            height={500}
            // Solid black: no gold ink, and it stays sharp on any printer.
            className="h-[7.5mm] w-auto self-start brightness-0"
          />
          <span className="text-[6.5pt] whitespace-nowrap">
            {copy.whatsapp} {siteConfig.contact.whatsapp.display}
          </span>
          <span className="text-[6.5pt]">{siteConfig.domain}</span>
        </div>
        <div
          className={cn(
            "flex flex-col justify-center border-l-[0.75pt]",
            rule,
            cell,
          )}
        >
          <span className={label}>{copy.title}</span>
          <span className="font-display text-[13pt] leading-tight font-bold whitespace-nowrap tabular-nums">
            {order.code}
          </span>
          <span className="text-[6.5pt]">{formatDate(order.placedAt)}</span>
        </div>
      </header>

      {/* Row 2: the address, taking the spare height. */}
      <section
        className={cn(
          "col-span-2 flex min-h-0 flex-col gap-[0.5mm] border-b-[0.75pt] px-[3mm] py-[2.5mm]",
          rule,
        )}
      >
        <span className={label}>{copy.deliverTo}</span>
        <span
          className={cn(
            "leading-tight font-bold break-words uppercase",
            nameSize,
          )}
        >
          {order.customer.name}
        </span>
        <span className="text-[14pt] leading-tight font-bold tabular-nums">
          {phone}
        </span>
        {whatsapp !== phone && (
          <span className="tabular-nums">
            {copy.whatsapp} {whatsapp}
          </span>
        )}
        <span
          className={cn(
            "mt-[1mm] break-words whitespace-pre-line",
            addressSize,
          )}
        >
          {order.customer.address}
        </span>
        <span className={cn("font-semibold", addressSize)}>
          {order.customer.city},{" "}
          <span className="uppercase">{order.customer.district}</span>
        </span>
      </section>

      {/* Row 3: what to collect, and how much is in the box. */}
      <section
        aria-label={box.title}
        className={cn(
          "flex flex-col justify-center border-b-[0.75pt]",
          rule,
          cell,
        )}
      >
        <span className={cn(label, "font-bold")}>{box.title}</span>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[8pt] font-bold uppercase">{box.label}</span>
          {money === "cod" && (
            <span className="text-[16pt] leading-none font-bold tabular-nums">
              {formatLKR(order.balance)}
            </span>
          )}
        </div>
        {order.deliveryMethod === "flash" && money !== "cancelled" && (
          <span className="mt-[0.8mm] text-[6.5pt]">
            <span className="font-bold uppercase">{copy.flash.title}</span> ·{" "}
            {copy.flash.label}
          </span>
        )}
      </section>
      <section
        className={cn(
          "flex flex-col justify-center border-b-[0.75pt] border-l-[0.75pt]",
          rule,
          cell,
        )}
      >
        <span className={label}>{copy.itemsLabel}</span>
        <span className="text-[9pt] font-bold">
          {plural(copy.lines, totals.lines)}
        </span>
        <span className="text-[7.5pt]">
          {plural(copy.pieces, totals.pieces)}
        </span>
      </section>

      {/* Row 4: note, sender and Packed by, with the QR in the corner. */}
      <div className={cn("flex min-w-0 flex-col gap-[1.5mm]", cell)}>
        {order.notes && (
          <p className="line-clamp-2 text-[7pt] break-words">
            <span className={cn(label, "mr-[1mm]")}>{copy.note}</span>
            {order.notes}
          </p>
        )}
        <p className="text-[7pt]">
          <span className={cn(label, "mr-[1mm]")}>{copy.from}</span>
          {siteConfig.documents.businessName}
          <span className="block whitespace-nowrap">
            {copy.whatsapp} {siteConfig.contact.whatsapp.display}
          </span>
        </p>
        <span className="mt-auto border-t border-black pt-[0.6mm] text-[6pt] tracking-wide uppercase">
          {copy.packedBy}
        </span>
      </div>
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-[0.6mm] border-l-[0.75pt] px-[1.5mm] py-[1.8mm] text-center",
          rule,
        )}
      >
        <QrSvg
          value={trackUrl}
          label={copy.qrCaption}
          className="size-[20mm]"
        />
        <span className="text-[5.5pt] leading-tight">{copy.qrCaption}</span>
      </div>
    </article>
  );
}

function SignLines({ size }: { size: SlipSize }) {
  return (
    <div
      className={cn(
        "grid break-inside-avoid grid-cols-2 gap-[5mm] pt-[3mm]",
        STYLE[size].label,
      )}
    >
      {[copy.packedBy, copy.checkedBy].map((label) => (
        <span
          key={label}
          className="border-t border-black pt-[0.8mm] tracking-wide uppercase"
        >
          {label}
        </span>
      ))}
    </div>
  );
}

function ItemsTable({
  items,
  size,
  showSku,
  caption,
  more,
}: {
  items: readonly Item[];
  size: SlipSize;
  showSku: boolean;
  caption: string;
  more?: string | null;
}) {
  const t = STYLE[size];
  const sku = "pl-[2mm] align-top";
  return (
    <table className="w-full shrink-0 border-collapse text-left">
      <caption
        className={cn(
          "pb-[1mm] text-left font-semibold tracking-[0.15em] uppercase",
          t.label,
        )}
      >
        {caption}
      </caption>
      <thead
        className={cn("border-y border-black tracking-wide uppercase", t.label)}
      >
        <tr>
          <th scope="col" className={cn("w-[6mm] font-semibold", t.cell)}>
            <span className="sr-only">{copy.packed}</span>
          </th>
          <th scope="col" className={cn("font-semibold", t.cell)}>
            {copy.item}
          </th>
          <th scope="col" className={cn("pl-[2mm] font-semibold", t.cell)}>
            {copy.size}
          </th>
          {showSku && (
            <th scope="col" className={cn(sku, "font-semibold", t.cell)}>
              {copy.sku}
            </th>
          )}
          <th
            scope="col"
            className={cn("w-[9mm] text-right font-semibold", t.cell)}
          >
            {copy.qty}
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr
            key={item.id}
            className="break-inside-avoid border-b border-neutral-400"
          >
            <td className={cn("align-top", t.cell)}>
              <span
                aria-hidden
                className="mt-[0.3mm] block size-[3.2mm] rounded-[0.6mm] border border-black"
              />
            </td>
            <td className={cn("align-top font-semibold break-words", t.cell)}>
              {item.name}
            </td>
            <td className={cn("pl-[2mm] align-top", t.cell)}>{item.label}</td>
            {showSku && (
              <td className={cn(sku, t.small, t.cell)}>{item.sku}</td>
            )}
            <td
              className={cn(
                "text-right align-top font-bold tabular-nums",
                t.qty,
                t.cell,
              )}
            >
              {item.quantity}
            </td>
          </tr>
        ))}
        {more && (
          <tr className="border-b border-neutral-400">
            <td className={t.cell} />
            <td
              colSpan={showSku ? 4 : 3}
              className={cn("font-semibold italic", t.cell)}
            >
              {more}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}

/**
 * Every item, for packing a big order, in the same family as the slip: a
 * framed header (shop | ITEM LIST + order code + date) with who it's for and
 * the totals, then a numbered checklist whose header row repeats on every
 * page, a total row and the sign-off. Not pasted, so it may run on. No
 * prices, address or phone: the slip carries those.
 */
function ItemList({ order, size }: { order: AdminOrder; size: SlipSize }) {
  const t = STYLE[size];
  const { totals } = slipItems(order.items, order.items.length);
  const showSku = size === "a5";
  const label = cn("font-semibold tracking-[0.15em] uppercase", t.label);
  const rule = "border-black";
  const cell =
    size === "a6" ? "px-[2.5mm] py-[1.8mm]" : "px-[3.5mm] py-[2.5mm]";
  const row = size === "a6" ? "py-[1.3mm]" : "py-[1.8mm]";
  const columns = showSku ? 6 : 5;

  return (
    <article className={cn("flex flex-col leading-snug", t.base, t.gap)}>
      <header className="grid grid-cols-[1fr_auto] border-[1.5pt] border-black">
        <div className={cn("flex flex-col justify-center gap-[0.6mm]", cell)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- prints; static SVG */}
          <img
            src={siteConfig.brand.logo.printLight}
            alt={siteConfig.legalName}
            width={1366}
            height={500}
            // Solid black: no gold ink, and it stays sharp on any printer.
            className={cn("w-auto self-start brightness-0", t.logo)}
          />
          <span className={cn("whitespace-nowrap", t.small)}>
            {copy.whatsapp} {siteConfig.contact.whatsapp.display}
          </span>
          <span className={t.small}>{siteConfig.domain}</span>
        </div>
        <div
          className={cn(
            "flex flex-col justify-center border-l-[0.75pt] text-right",
            rule,
            cell,
          )}
        >
          <span className={label}>{copy.listTitle}</span>
          <span
            className={cn(
              "font-display leading-tight font-bold whitespace-nowrap tabular-nums",
              t.code,
            )}
          >
            {order.code}
          </span>
          <span className={t.small}>{formatDate(order.placedAt)}</span>
        </div>
        <div
          className={cn(
            "col-span-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-[0.5mm] border-t-[0.75pt]",
            rule,
            cell,
          )}
        >
          <span className="min-w-0">
            <span className={cn(label, "mr-[1.5mm]")}>{copy.listFor}</span>
            <span className="font-bold break-words">{order.customer.name}</span>
            <span>
              {" "}
              · {order.customer.city},{" "}
              <span className="uppercase">{order.customer.district}</span>
            </span>
          </span>
          <span className="font-bold whitespace-nowrap">
            {plural(copy.lines, totals.lines)} ·{" "}
            {plural(copy.pieces, totals.pieces)}
          </span>
        </div>
      </header>

      <table className="w-full border-collapse text-left">
        <thead className={cn("border-b-[1pt] border-black uppercase", label)}>
          <tr>
            <th scope="col" className={cn("w-[6mm]", row)}>
              <span className="sr-only">{copy.packed}</span>
            </th>
            <th scope="col" className={cn("w-[7mm] text-right", row)}>
              {copy.index}
            </th>
            <th scope="col" className={cn("pl-[2.5mm]", row)}>
              {copy.item}
            </th>
            <th scope="col" className={cn("pl-[2mm]", row)}>
              {copy.size}
            </th>
            {showSku && (
              <th scope="col" className={cn("pl-[2mm]", row)}>
                {copy.sku}
              </th>
            )}
            <th scope="col" className={cn("w-[10mm] text-right", row)}>
              {copy.qty}
            </th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, i) => (
            <tr
              key={item.id}
              className="break-inside-avoid border-b border-neutral-400"
            >
              <td className={cn("align-top", row)}>
                <span
                  aria-hidden
                  className="mt-[0.2mm] block size-[3.5mm] rounded-[0.6mm] border border-black"
                />
              </td>
              <td
                className={cn(
                  "text-right align-top text-neutral-600 tabular-nums",
                  row,
                )}
              >
                {i + 1}
              </td>
              <td
                className={cn(
                  "pl-[2.5mm] align-top font-semibold break-words",
                  row,
                )}
              >
                {item.name}
              </td>
              <td className={cn("pl-[2mm] align-top", row)}>{item.label}</td>
              {showSku && (
                <td className={cn("pl-[2mm] align-top", t.small, row)}>
                  {item.sku}
                </td>
              )}
              <td
                className={cn(
                  "text-right align-top font-bold tabular-nums",
                  t.qty,
                  row,
                )}
              >
                {item.quantity}
              </td>
            </tr>
          ))}
          {/* Last body row, not <tfoot>: Chrome repeats a tfoot on every page. */}
          <tr className="break-inside-avoid border-t-[1.5pt] border-black font-bold">
            <td className={row} />
            <td
              colSpan={columns - 3}
              className={cn("pl-[2.5mm] uppercase", row)}
            >
              <span className="tracking-[0.12em]">{copy.total}</span>
            </td>
            <td className={cn("pl-[2mm]", row)}>
              {plural(copy.lines, totals.lines)}
            </td>
            <td className={cn("text-right tabular-nums", t.qty, row)}>
              {totals.pieces}
            </td>
          </tr>
        </tbody>
      </table>

      <div
        className={cn(
          "grid break-inside-avoid grid-cols-3 gap-[5mm] pt-[5mm]",
          t.label,
        )}
      >
        {[copy.packedBy, copy.checkedBy, copy.date].map((name) => (
          <span
            key={name}
            className="border-t border-black pt-[0.8mm] tracking-wide uppercase"
          >
            {name}
          </span>
        ))}
      </div>
    </article>
  );
}
