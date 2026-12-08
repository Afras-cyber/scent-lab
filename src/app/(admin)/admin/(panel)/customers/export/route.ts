import { toCsv } from "@/features/customers/csv";
import { listCustomersForExport } from "@/features/customers/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";

// Every customer as a CSV download (admins only). Built on request, never
// stored; nothing about the customers is logged.
export async function GET() {
  await requireAdmin("customers");
  const rows = await listCustomersForExport();

  const csv = toCsv([
    [
      "Name",
      "Phone",
      "WhatsApp",
      "Email",
      "City",
      "District",
      "Delivered orders",
      "Spend (LKR)",
      "All orders",
      "First order",
      "Last order",
      "Tags",
    ],
    ...rows.map((c) => [
      c.name,
      c.phone_e164,
      c.whatsapp_e164 ?? c.phone_e164,
      c.email,
      c.city,
      c.district,
      c.delivered_orders ?? 0,
      c.spend_lkr ?? 0,
      c.all_orders ?? 0,
      c.first_order_at.slice(0, 10),
      c.last_order_at.slice(0, 10),
      c.tags.join("; "),
    ]),
  ]);

  const date = new Date().toISOString().slice(0, 10);
  // The BOM makes Excel read the file as UTF-8 (Sinhala and Tamil names).
  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ayad-customers-${date}.csv"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
