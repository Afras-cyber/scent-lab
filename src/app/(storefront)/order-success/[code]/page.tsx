import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { OrderSuccess } from "@/components/checkout/order-success";
import { checkoutConfig, commerceConfig } from "@/config";
import { getLastOrder } from "@/features/checkout/last-order";
import { getBankDetails } from "@/features/settings/queries";

export const metadata: Metadata = {
  title: checkoutConfig.success.eyebrow,
  robots: { index: false, follow: false },
};

const CODE_PATTERN = new RegExp(
  `^${commerceConfig.orderCodePrefix}-\\d{1,10}$`,
);

export default function OrderSuccessPage({
  params,
}: PageProps<"/order-success/[code]">) {
  return (
    <div className="container-page py-8 lg:py-14">
      <Suspense
        fallback={
          <div className="mx-auto h-80 w-full max-w-2xl animate-pulse rounded-[20px] bg-muted" />
        }
      >
        <OrderSuccessContent params={params} />
      </Suspense>
    </div>
  );
}

// Reads the checkout cookie, so it renders per request.
async function OrderSuccessContent({
  params,
}: Pick<PageProps<"/order-success/[code]">, "params">) {
  const { code } = await params;
  if (!CODE_PATTERN.test(code)) notFound();
  const [order, bank] = await Promise.all([
    getLastOrder(code),
    getBankDetails(),
  ]);
  return <OrderSuccess code={code} order={order} bank={bank} />;
}
