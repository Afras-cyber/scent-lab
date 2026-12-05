import { NextResponse, type NextRequest } from "next/server";

import { quickSearchOrders } from "@/features/orders/admin-queries";
import { quickSearchSchema } from "@/features/orders/quick-search";

// The order search popup's results. Staff only (`quickSearchOrders` checks);
// never cached, and the query is never logged (it can be a phone number).
export async function GET(request: NextRequest) {
  const parsed = quickSearchSchema.safeParse({
    q: request.nextUrl.searchParams.get("q") ?? "",
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }
  const rows = await quickSearchOrders(parsed.data.q);
  return NextResponse.json(rows, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
