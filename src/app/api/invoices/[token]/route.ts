import { NextResponse, type NextRequest } from "next/server";

import { renderOrderDocument } from "@/features/invoices/pdf/order-document";
import { getOrderCode, getOrderDocument } from "@/features/invoices/queries";
import { verifyDocumentLink } from "@/lib/invoice-token";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

const PRIVATE = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

function notFound() {
  return new NextResponse("This link is not valid.", {
    status: 404,
    headers: PRIVATE,
  });
}

/**
 * Invoice or receipt PDF behind a signed link (shared on WhatsApp, Track
 * Order, success page). Rendered on every request, never stored. An expired
 * link sends the customer to Track Order, which gives a fresh one.
 */
export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/invoices/[token]">,
) {
  if (!(await rateLimit("documents", getClientIp(request.headers))).ok) {
    return new NextResponse("Too many requests. Please try again later.", {
      status: 429,
      headers: PRIVATE,
    });
  }

  const token = verifyDocumentLink((await ctx.params).token);
  if (!token.ok && token.reason === "invalid") return notFound();

  try {
    if (!token.ok) {
      const code = await getOrderCode(token.orderId);
      if (!code) return notFound();
      const target = new URL("/track-order", request.nextUrl);
      target.searchParams.set("code", code);
      target.searchParams.set("link", "expired");
      return NextResponse.redirect(target, { status: 303, headers: PRIVATE });
    }

    const doc = await getOrderDocument(token.orderId, token.kind);
    if (!doc) return notFound();
    const pdf = await renderOrderDocument(doc);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        ...PRIVATE,
        "Content-Type": "application/pdf",
        // Download straight away: in-app browsers (WhatsApp) often fail to preview.
        "Content-Disposition": `attachment; filename="${doc.number}.pdf"`,
      },
    });
  } catch (error) {
    console.error((error as Error).message);
    return new NextResponse("Something went wrong. Please try again.", {
      status: 500,
      headers: PRIVATE,
    });
  }
}
