import type { Metadata } from "next";
import { Suspense } from "react";

import {
  CheckoutPage as CheckoutBody,
  CheckoutSkeleton,
} from "@/components/checkout/checkout-page";
import { checkoutConfig } from "@/config";
import {
  getDeliverySettings,
  getDeliveryZones,
} from "@/features/catalog/queries";
import { getBankDetails } from "@/features/settings/queries";

const { page } = checkoutConfig;

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <div className="container-page pt-4 pb-40 lg:pt-6 lg:pb-24">
      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutContent />
      </Suspense>
    </div>
  );
}

// Cached delivery zones, delivery settings and bank details; the cart and
// the form are client-side.
async function CheckoutContent() {
  const [zones, settings, bank] = await Promise.all([
    getDeliveryZones(),
    getDeliverySettings(),
    getBankDetails(),
  ]);
  return <CheckoutBody zones={zones} settings={settings} bank={bank} />;
}
