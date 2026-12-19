import { NextResponse, type NextRequest } from "next/server";

import { getOrderAlerts } from "@/features/orders/admin-queries";
import { orderAlertsSchema } from "@/features/orders/alerts-schema";

// The panel's new-order alerts, polled by every open admin page. Staff only
// (`getOrderAlerts` checks); never cached.
export async function GET(request: NextRequest) {
  const parsed = orderAlertsSchema.safeParse({
    since: request.nextUrl.searchParams.get("since") || undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }
  const alerts = await getOrderAlerts(parsed.data.since ?? null);
  return NextResponse.json(alerts, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
