import "server-only";

import {
  Document,
  Page,
  renderToBuffer,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";

import { checkoutConfig, documentsConfig, siteConfig } from "@/config";
import { formatDate, formatLKR } from "@/lib/format";
import { fillMessage } from "@/lib/whatsapp/link";

import type { OrderDocument as OrderDocumentData } from "../queries";

const copy = documentsConfig;

// Brand colours from globals.css. Built-in PDF fonts (Times for headings,
// Helvetica for text) keep the file small and need no font files.
const color = {
  deep: "#081B1A",
  gold: "#BDA23D",
  muted: "#6B7370",
  line: "#E4E1D8",
  cream: "#F6F4EE",
};

const s = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: color.deep,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 18,
    borderBottomWidth: 2,
    borderBottomColor: color.gold,
  },
  brand: { fontFamily: "Times-Bold", fontSize: 20, letterSpacing: 3 },
  small: { fontSize: 9, color: color.muted },
  title: {
    fontFamily: "Times-Bold",
    fontSize: 22,
    textAlign: "right",
  },
  meta: { flexDirection: "row", gap: 32, marginTop: 24 },
  label: {
    fontSize: 8,
    color: color.muted,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 3,
  },
  value: { fontFamily: "Helvetica-Bold", fontSize: 11 },
  table: { marginTop: 28 },
  row: {
    flexDirection: "row",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: color.line,
  },
  headRow: {
    flexDirection: "row",
    paddingVertical: 6,
    backgroundColor: color.cream,
    borderRadius: 4,
  },
  cellItem: { flex: 1, paddingHorizontal: 8 },
  cellQty: { width: 40, textAlign: "right", paddingHorizontal: 8 },
  cellMoney: { width: 80, textAlign: "right", paddingHorizontal: 8 },
  itemName: { fontFamily: "Times-Roman", fontSize: 11 },
  totals: { marginTop: 16, marginLeft: "auto", width: 220, gap: 5 },
  totalRow: { flexDirection: "row", justifyContent: "space-between" },
  grandTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: color.deep,
  },
  grandText: { fontFamily: "Helvetica-Bold", fontSize: 13 },
  savings: { textAlign: "right" },
  paid: {
    marginTop: 24,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 2,
    borderColor: color.gold,
    borderRadius: 999,
  },
  paidStamp: {
    fontFamily: "Helvetica-Bold",
    fontSize: 14,
    color: color.gold,
    letterSpacing: 2,
  },
  footer: {
    position: "absolute",
    left: 40,
    right: 40,
    bottom: 32,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: color.line,
    textAlign: "center",
    gap: 3,
  },
});

/** An A4 invoice or receipt. Same data in, same PDF out. */
export function OrderDocument({ doc }: { doc: OrderDocumentData }) {
  const title = copy.titles[doc.kind];
  const trackUrl = `${siteConfig.url}/track-order`;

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
        <View style={s.header}>
          <View style={{ gap: 4 }}>
            <Text style={s.brand}>{siteConfig.documents.businessName}</Text>
            <Text style={s.small}>
              WhatsApp {siteConfig.contact.whatsapp.display}
            </Text>
            <Text style={s.small}>{siteConfig.domain}</Text>
          </View>
          <View style={{ gap: 4 }}>
            <Text style={s.title}>{title}</Text>
            <Text style={[s.small, { textAlign: "right" }]}>{doc.number}</Text>
          </View>
        </View>

        <View style={s.meta}>
          <View>
            <Text style={s.label}>{copy.number[doc.kind]}</Text>
            <Text style={s.value}>{doc.number}</Text>
          </View>
          <View>
            <Text style={s.label}>{copy.date}</Text>
            <Text style={s.value}>{formatDate(doc.issuedAt)}</Text>
          </View>
          <View>
            <Text style={s.label}>{copy.orderCode}</Text>
            <Text style={s.value}>{doc.orderCode}</Text>
          </View>
          <View>
            <Text style={s.label}>{copy.payment}</Text>
            <Text style={s.value}>
              {checkoutConfig.paymentOptions[doc.paymentMethod].label}
            </Text>
          </View>
        </View>

        <View style={{ marginTop: 20, gap: 3 }}>
          <Text style={s.label}>{copy.billedTo}</Text>
          <Text style={s.value}>{doc.customer.name}</Text>
          <Text>
            {doc.customer.city}, {doc.customer.district}
          </Text>
          <Text style={s.small}>{doc.customer.phone}</Text>
        </View>

        <View style={s.table}>
          <View style={s.headRow}>
            <Text style={[s.label, s.cellItem, { marginBottom: 0 }]}>
              {copy.table.item}
            </Text>
            <Text style={[s.label, s.cellQty, { marginBottom: 0 }]}>
              {copy.table.quantity}
            </Text>
            <Text style={[s.label, s.cellMoney, { marginBottom: 0 }]}>
              {copy.table.unitPrice}
            </Text>
            <Text style={[s.label, s.cellMoney, { marginBottom: 0 }]}>
              {copy.table.lineTotal}
            </Text>
          </View>
          {doc.items.map((item, i) => (
            <View key={i} style={s.row} wrap={false}>
              <View style={s.cellItem}>
                <Text style={s.itemName}>{item.name}</Text>
                <Text style={s.small}>{item.label}</Text>
              </View>
              <Text style={s.cellQty}>{item.quantity}</Text>
              <Text style={s.cellMoney}>{formatLKR(item.unitPrice)}</Text>
              <Text style={s.cellMoney}>{formatLKR(item.lineTotal)}</Text>
            </View>
          ))}
        </View>

        <View style={s.totals}>
          <View style={s.totalRow}>
            <Text style={s.small}>{copy.subtotal}</Text>
            <Text>{formatLKR(doc.subtotal)}</Text>
          </View>
          <View style={s.totalRow}>
            <Text style={s.small}>
              {copy.delivery} · {copy.deliveryMethods[doc.deliveryMethod]}
            </Text>
            <Text>
              {doc.deliveryMethod === "flash"
                ? copy.flashFee
                : doc.deliveryFee === 0
                  ? copy.free
                  : formatLKR(doc.deliveryFee)}
            </Text>
          </View>
          {doc.handlingFee > 0 && (
            <View style={s.totalRow}>
              <Text style={s.small}>{copy.handling}</Text>
              <Text>{formatLKR(doc.handlingFee)}</Text>
            </View>
          )}
          <View style={s.grandTotal}>
            <Text style={s.grandText}>{copy.total}</Text>
            <Text style={s.grandText}>{formatLKR(doc.total)}</Text>
          </View>
          {doc.discount > 0 && (
            <Text style={[s.small, s.savings]}>
              {fillMessage(copy.savings, { amount: formatLKR(doc.discount) })}
            </Text>
          )}
        </View>

        {doc.paid && (
          <View style={s.paid}>
            <Text style={s.paidStamp}>{copy.paidStamp}</Text>
            <Text style={s.small}>
              {fillMessage(copy.paidOn, {
                amount: formatLKR(doc.paid.amount),
                date: formatDate(doc.paid.at),
              })}
            </Text>
          </View>
        )}

        <View style={s.footer} fixed>
          <Text style={{ fontFamily: "Times-Italic", fontSize: 11 }}>
            {copy.thanks}
          </Text>
          <Text style={s.small}>
            {fillMessage(copy.trackNote, { url: trackUrl })}
          </Text>
        </View>
      </Page>
    </Document>
  );
}

/** The PDF bytes. Node runtime only. */
export function renderOrderDocument(doc: OrderDocumentData): Promise<Buffer> {
  return renderToBuffer(<OrderDocument doc={doc} />);
}
