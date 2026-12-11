import { getDeliverySettings } from "@/features/catalog/queries";

import { CartDrawer } from "./cart-drawer";

/** Loads the (cached) free-delivery settings for the drawer's progress bar. */
export async function CartDrawerLoader() {
  const { freeDeliveryThreshold, freeDeliveryTypes } =
    await getDeliverySettings();
  return (
    <CartDrawer
      freeDeliveryThreshold={freeDeliveryThreshold}
      freeDeliveryTypes={freeDeliveryTypes}
    />
  );
}
