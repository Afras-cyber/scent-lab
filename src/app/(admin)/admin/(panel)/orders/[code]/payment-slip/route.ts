import { notFound } from "next/navigation";

import { requireAdmin } from "@/lib/auth/guards";
import { normalizeOrderCode } from "@/lib/order-code";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// The bank slip, served from the private bucket through this route (staff
// only), so it opens from any device that can reach the admin, never from a
// public storage link.
const CONTENT_TYPES = { webp: "image/webp", pdf: "application/pdf" } as const;

export async function GET(
  _request: Request,
  { params }: RouteContext<"/admin/orders/[code]/payment-slip">,
) {
  await requireAdmin("orders");
  const code = normalizeOrderCode((await params).code);
  if (!code) notFound();

  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("orders")
    .select("payment_slip_path")
    .eq("code", code)
    .maybeSingle();
  if (error) throw new Error(`Slip lookup failed: ${error.code}`);
  const path = data?.payment_slip_path;
  const ext = path?.split(".").pop() as keyof typeof CONTENT_TYPES | undefined;
  if (!path || !ext || !(ext in CONTENT_TYPES)) notFound();

  const file = await db.storage.from("payment-slips").download(path);
  if (file.error) {
    console.error("Slip download failed", file.error.name);
    notFound();
  }
  return new Response(file.data, {
    headers: {
      "Content-Type": CONTENT_TYPES[ext],
      "Content-Disposition": `inline; filename="${code}-slip.${ext}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
