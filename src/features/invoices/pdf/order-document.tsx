import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  Document,
  Image,
  Page,
  renderToBuffer,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import sharp from "sharp";

import { checkoutConfig, documentsConfig, siteConfig } from "@/config";
import { formatDate, formatLKR } from "@/lib/format";
import { fillMessage } from "@/lib/whatsapp/link";

import type {
  OrderDocument as OrderDocumentData,
  PaymentState,
} from "../queries";
import { QrCode } from "./qr-code";

const copy = documentsConfig;

// Brand colours from globals.css. Built-in PDF fonts (Times for headings,
// Helvetica for text) keep the file small and need no font files. They only
// cover Latin-1, so use "-" for minus signs, not "−".
const color = {
  deep: "#081B1A",
  deepSoft: "#243533",
  gold: "#BDA23D",
  goldSoft: "#D9C67E",
  muted: "#6B7370",
  line: "#E4E1D8",
  cream: "#F6F4EE",
  white: "#FFFFFF",
};

const stateColor: Record<PaymentState, string> = {
  paid: "#2E7D4F",
  partial: "#B7791F",
  unpaid: "#B42318",
  cod: color.deep,
  refunded: color.muted,
};

// A4 is 595 × 842 pt; 56 pt (about 20 mm) side margins.
const MARGIN = 56;
const TOP = 40;

const s = StyleSheet.create({
  page: {
    paddingTop: TOP,
    paddingBottom: 96,
    paddingHorizontal: MARGIN,
    fontFamily: "Helvetica",
    fontSize: 9.5,
    color: color.deep,
    backgroundColor: color.white,
  },

  // Header band, edge to edge on the first page.
  band: {
    marginTop: -TOP,
    marginHorizontal: -MARGIN,
    paddingHorizontal: MARGIN,
    paddingTop: 30,
    paddingBottom: 24,
    backgroundColor: color.deep,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  bandRule: {
    marginHorizontal: -MARGIN,
    height: 3,
    backgroundColor: color.gold,
  },
  logo: { width: 120, height: 44, marginBottom: 8 },
  brandName: {
    fontFamily: "Times-Bold",
    fontSize: 18,
    letterSpacing: 3,
    color: color.gold,
    marginBottom: 8,
  },
  bandText: { fontSize: 8.5, color: color.goldSoft, marginTop: 2 },
  title: {
    fontFamily: "Times-Bold",
    fontSize: 28,
    letterSpacing: 4,
    color: color.gold,
    textAlign: "right",
    textTransform: "uppercase",
  },
  bandNumber: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    color: color.white,
    textAlign: "right",
    marginTop: 4,
  },
  bandSub: {
    fontSize: 8.5,
    color: color.goldSoft,
    textAlign: "right",
    marginTop: 2,
  },

  // Billed to / order / payment / QR.
  info: { flexDirection: "row", marginTop: 24, gap: 16 },
  infoCol: { flex: 1, gap: 3 },
  label: {
    fontSize: 7.5,
    color: color.muted,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  strong: { fontFamily: "Helvetica-Bold", fontSize: 10.5 },
  muted: { color: color.muted },
  small: { fontSize: 8, color: color.muted },
  pair: { flexDirection: "row", justifyContent: "space-between", gap: 6 },
  pill: {
    alignSelf: "flex-start",
    marginTop: 4,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderRadius: 999,
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  qr: { width: 86, alignItems: "center" },
  qrBox: {
    padding: 4,
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: 6,
  },
  qrCaption: {
    fontSize: 7,
    color: color.muted,
    textAlign: "center",
    marginTop: 4,
  },

  // Items.
  table: { marginTop: 26 },
  headRow: {
    flexDirection: "row",
    paddingVertical: 7,
    backgroundColor: color.deep,
    borderRadius: 4,
  },
  headCell: {
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
    color: color.gold,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  row: {
    flexDirection: "row",
    paddingVertical: 6,
    borderBottomWidth: 0.75,
    borderBottomColor: color.line,
  },
  cellIndex: { width: 22, paddingLeft: 8 },
  cellItem: { flex: 1, paddingHorizontal: 8 },
  cellQty: { width: 32, textAlign: "center" },
  cellMoney: { width: 76, textAlign: "right", paddingRight: 8 },
  itemName: { fontFamily: "Times-Bold", fontSize: 10.5 },
  offerTag: { fontSize: 7.5, color: color.gold, marginTop: 2 },
  struck: { textDecoration: "line-through", color: color.muted },

  // Payments + totals.
  bottom: { flexDirection: "row", gap: 20, marginTop: 18 },
  paymentsBox: {
    flex: 1,
    alignSelf: "flex-start",
    padding: 12,
    backgroundColor: color.cream,
    borderRadius: 8,
    gap: 4,
  },
  paymentRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
    borderBottomWidth: 0.5,
    borderBottomColor: color.line,
  },
  totals: { width: 220, gap: 5 },
  totalRow: { flexDirection: "row", justifyContent: "space-between" },
  grandTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: color.deep,
    borderRadius: 4,
  },
  grandText: { fontFamily: "Helvetica-Bold", fontSize: 12, color: color.white },
  grandAmount: {
    fontFamily: "Helvetica-Bold",
    fontSize: 13,
    color: color.gold,
  },
  balanceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: color.deep,
  },

  stamp: {
    alignSelf: "flex-end",
    marginTop: 22,
    marginRight: 24,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 2.5,
    borderColor: color.gold,
    borderRadius: 6,
    transform: "rotate(-6deg)",
    alignItems: "center",
  },
  stampText: {
    fontFamily: "Helvetica-Bold",
    fontSize: 16,
    letterSpacing: 3,
    color: color.gold,
  },
  stampDate: { fontSize: 8, color: color.gold, marginTop: 2 },

  footer: {
    position: "absolute",
    left: MARGIN,
    right: MARGIN,
    bottom: 30,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: color.gold,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  thanks: { fontFamily: "Times-Italic", fontSize: 12, marginBottom: 3 },
});

function Row({
  label,
  value,
  bold,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <View style={s.totalRow}>
      <Text style={bold ? s.strong : s.muted}>{label}</Text>
      <Text style={bold ? s.strong : undefined}>{value}</Text>
    </View>
  );
}

function HeaderBand({
  doc,
  logo,
}: {
  doc: OrderDocumentData;
  logo: Buffer | null;
}) {
  return (
    <>
      <View style={s.band}>
        <View>
          {/* The logo carries the business name. */}
          {logo ? (
            // react-pdf images take no alt text; the PDF title names the shop.
            // eslint-disable-next-line jsx-a11y/alt-text
            <Image style={s.logo} src={{ data: logo, format: "png" }} />
          ) : (
            <Text style={s.brandName}>{siteConfig.documents.businessName}</Text>
          )}
          <Text style={s.bandText}>
            WhatsApp {siteConfig.contact.whatsapp.display}
          </Text>
          <Text style={s.bandText}>{siteConfig.domain}</Text>
        </View>
        <View>
          <Text style={s.title}>{copy.titles[doc.kind]}</Text>
          <Text style={s.bandNumber}>{doc.number}</Text>
          <Text style={s.bandSub}>
            {copy.date} {formatDate(doc.issuedAt)}
          </Text>
          {doc.kind === "receipt" && doc.paymentState === "paid" && (
            <Text style={s.bandSub}>{copy.receivedInFull}</Text>
          )}
        </View>
      </View>
      <View style={s.bandRule} />
    </>
  );
}

function InfoRow({ doc }: { doc: OrderDocumentData }) {
  const state = doc.paymentState;
  return (
    <View style={s.info}>
      <View style={s.infoCol}>
        <Text style={s.label}>{copy.billedTo}</Text>
        <Text style={s.strong}>{doc.customer.name}</Text>
        <Text>
          {doc.customer.city}, {doc.customer.district}
        </Text>
        <Text style={s.muted}>{doc.customer.phone}</Text>
      </View>

      <View style={s.infoCol}>
        <Text style={s.label}>{copy.orderDetails}</Text>
        <View style={s.pair}>
          <Text style={s.muted}>{copy.orderCode}</Text>
          <Text style={{ fontFamily: "Helvetica-Bold" }}>{doc.orderCode}</Text>
        </View>
        <View style={s.pair}>
          <Text style={s.muted}>{copy.orderDate}</Text>
          <Text>{formatDate(doc.orderedAt)}</Text>
        </View>
        <View style={s.pair}>
          <Text style={s.muted}>{copy.delivery}</Text>
          <Text>{copy.deliveryMethods[doc.deliveryMethod]}</Text>
        </View>
        {doc.deliveredAt ? (
          <View style={s.pair}>
            <Text style={s.muted}>{copy.deliveredOn}</Text>
            <Text>{formatDate(doc.deliveredAt)}</Text>
          </View>
        ) : (
          <View style={s.pair}>
            <Text style={s.muted}>{copy.status}</Text>
            <Text>{copy.statuses[doc.status]}</Text>
          </View>
        )}
      </View>

      <View style={s.infoCol}>
        <Text style={s.label}>{copy.payment}</Text>
        <Text style={{ fontFamily: "Helvetica-Bold" }}>
          {checkoutConfig.paymentOptions[doc.paymentMethod].label}
        </Text>
        <Text
          style={[
            s.pill,
            { color: stateColor[state], borderColor: stateColor[state] },
          ]}
        >
          {copy.paymentStates[state]}
        </Text>
      </View>

      <View style={s.qr}>
        <View style={s.qrBox}>
          <QrCode value={doc.trackUrl} size={68} color={color.deep} />
        </View>
        <Text style={s.qrCaption}>{copy.qrCaption}</Text>
      </View>
    </View>
  );
}

function ItemsTable({ doc }: { doc: OrderDocumentData }) {
  // The offer price column only appears when an offer lowered a price.
  const hasOffers = doc.items.some((i) => i.listPrice > i.unitPrice);
  return (
    <View style={s.table}>
      <View style={s.headRow} fixed>
        <Text style={[s.headCell, s.cellIndex]}>{copy.table.index}</Text>
        <Text style={[s.headCell, s.cellItem]}>{copy.table.item}</Text>
        <Text style={[s.headCell, s.cellQty]}>{copy.table.quantity}</Text>
        <Text style={[s.headCell, s.cellMoney]}>{copy.table.listPrice}</Text>
        {hasOffers && (
          <Text style={[s.headCell, s.cellMoney]}>{copy.table.offerPrice}</Text>
        )}
        <Text style={[s.headCell, s.cellMoney]}>{copy.table.amount}</Text>
      </View>
      {doc.items.map((item, i) => {
        const discounted = item.listPrice > item.unitPrice;
        return (
          <View key={i} style={s.row} wrap={false}>
            <Text style={[s.cellIndex, s.muted]}>{i + 1}</Text>
            <View style={s.cellItem}>
              <Text style={s.itemName}>{item.name}</Text>
              <Text style={s.small}>{item.label}</Text>
              {discounted && item.offerTitle && (
                <Text style={s.offerTag}>{item.offerTitle}</Text>
              )}
            </View>
            <Text style={s.cellQty}>{item.quantity}</Text>
            <Text
              style={[s.cellMoney, hasOffers && discounted ? s.struck : {}]}
            >
              {formatLKR(item.listPrice)}
            </Text>
            {hasOffers && (
              <Text style={s.cellMoney}>{formatLKR(item.unitPrice)}</Text>
            )}
            <Text style={[s.cellMoney, { fontFamily: "Helvetica-Bold" }]}>
              {formatLKR(item.lineTotal)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function PaymentsBox({ doc }: { doc: OrderDocumentData }) {
  return (
    <View style={s.paymentsBox} wrap={false}>
      <Text style={s.label}>{copy.payments}</Text>
      {doc.payments.length === 0 ? (
        <Text style={s.muted}>
          {doc.paymentState === "cod"
            ? fillMessage(copy.codNote, { amount: formatLKR(doc.balance) })
            : copy.noPayments}
        </Text>
      ) : (
        doc.payments.map((p, i) => (
          <View key={i} style={s.paymentRow}>
            <View>
              <Text>{formatDate(p.at)}</Text>
              <Text style={s.small}>
                {checkoutConfig.paymentOptions[p.method].label}
              </Text>
            </View>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>
              {formatLKR(p.amount)}
            </Text>
          </View>
        ))
      )}
    </View>
  );
}

function Totals({ doc }: { doc: OrderDocumentData }) {
  const delivery =
    doc.deliveryMethod === "flash"
      ? copy.flashFee
      : doc.deliveryFee === 0
        ? copy.free
        : formatLKR(doc.deliveryFee);
  return (
    <View style={s.totals} wrap={false}>
      {doc.discount > 0 && (
        <>
          <Row label={copy.itemsTotal} value={formatLKR(doc.listSubtotal)} />
          <View style={s.totalRow}>
            <Text style={{ color: color.gold }}>{copy.offerDiscount}</Text>
            <Text style={{ color: color.gold }}>
              - {formatLKR(doc.discount)}
            </Text>
          </View>
        </>
      )}
      <Row label={copy.subtotal} value={formatLKR(doc.subtotal)} />
      <Row
        label={`${copy.delivery} (${copy.deliveryMethods[doc.deliveryMethod]})`}
        value={delivery}
      />
      {doc.handlingFee > 0 && (
        <Row label={copy.handling} value={formatLKR(doc.handlingFee)} />
      )}
      <View style={s.grandTotal}>
        <Text style={s.grandText}>{copy.total}</Text>
        <Text style={s.grandAmount}>{formatLKR(doc.total)}</Text>
      </View>
      <Row label={copy.amountPaid} value={formatLKR(doc.amountPaid)} />
      <View style={s.balanceRow}>
        <Text style={s.strong}>{copy.balanceDue}</Text>
        <Text style={[s.strong, { color: stateColor[doc.paymentState] }]}>
          {doc.paymentState === "paid"
            ? copy.paymentStates.paid
            : formatLKR(doc.balance)}
        </Text>
      </View>
    </View>
  );
}

function Footer() {
  return (
    <View style={s.footer} fixed>
      <View>
        <Text style={s.thanks}>{copy.thanks}</Text>
        <Text style={s.small}>
          {fillMessage(copy.questions, {
            whatsapp: siteConfig.contact.whatsapp.display,
            site: siteConfig.domain,
          })}
        </Text>
        <Text style={[s.small, { marginTop: 2 }]}>
          {copy.computerGenerated}
        </Text>
      </View>
      <Text
        style={s.small}
        render={({ pageNumber, totalPages }) =>
          fillMessage(copy.page, {
            page: String(pageNumber),
            pages: String(totalPages),
          })
        }
      />
    </View>
  );
}

/** An A4 invoice or receipt. Same data in, same PDF out. */
export function OrderDocument({
  doc,
  logo,
}: {
  doc: OrderDocumentData;
  /** The gold logo as PNG; the business name is shown without it. */
  logo: Buffer | null;
}) {
  const title = copy.titles[doc.kind];
  const lastPayment = doc.payments.at(-1);

  return (
    <Document
      title={`${title} ${doc.number}`}
      author={siteConfig.documents.businessName}
      creator={siteConfig.documents.businessName}
      producer={siteConfig.documents.businessName}
      // Fixed dates keep the bytes identical on every download.
      creationDate={new Date(doc.issuedAt)}
      modificationDate={new Date(doc.issuedAt)}
    >
      <Page size="A4" style={s.page}>
        <HeaderBand doc={doc} logo={logo} />
        <InfoRow doc={doc} />
        <ItemsTable doc={doc} />
        <View style={s.bottom}>
          <PaymentsBox doc={doc} />
          <Totals doc={doc} />
        </View>
        {doc.paymentState === "paid" && lastPayment && (
          <View style={s.stamp} wrap={false}>
            <Text style={s.stampText}>{copy.paidStamp}</Text>
            <Text style={s.stampDate}>{formatDate(lastPayment.at)}</Text>
          </View>
        )}
        <Footer />
      </Page>
    </Document>
  );
}

const LOGO_FILE = path.join(
  process.cwd(),
  "public",
  siteConfig.brand.logo.darkPng,
);

let logoPromise: Promise<Buffer | null> | undefined;

/** The gold logo, shrunk once per process so each PDF stays small. */
function loadLogo(): Promise<Buffer | null> {
  logoPromise ??= readFile(LOGO_FILE)
    .then((file) => sharp(file).resize({ width: 480 }).png().toBuffer())
    .catch(() => {
      logoPromise = undefined;
      return null;
    });
  return logoPromise;
}

/** The PDF bytes. Node runtime only. */
export async function renderOrderDocument(
  doc: OrderDocumentData,
): Promise<Buffer> {
  return renderToBuffer(<OrderDocument doc={doc} logo={await loadLogo()} />);
}
