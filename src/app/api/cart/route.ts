import { NextResponse, type NextRequest } from "next/server";

import { getDeliverySettings } from "@/features/catalog/queries";
import { getCartItems } from "@/features/cart/queries";
import { cartIdsSchema } from "@/features/cart/schemas";
import type { CartDetails } from "@/features/cart/types";

// Cart drawer lines: live price and stock for the variant ids in the cart.
// Never cached, since stock changes with every order.
export async function GET(request: NextRequest) {
  const parsed = cartIdsSchema.safeParse(
    request.nextUrl.searchParams.get("ids") ?? "",
  );
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const [items, { freeDeliveryThreshold, freeDeliveryTypes }] =
    await Promise.all([getCartItems(parsed.data), getDeliverySettings()]);
  return NextResponse.json(
    { items, freeDeliveryThreshold, freeDeliveryTypes } satisfies CartDetails,
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
}
