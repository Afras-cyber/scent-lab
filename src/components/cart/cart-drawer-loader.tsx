import {
  getDeliverySettings,
  getDeliveryZones,
} from "@/features/catalog/queries";

import { CartDrawer } from "./cart-drawer";

/** Loads the (cached) delivery zones and delivery settings for the drawer. */
export async function CartDrawerLoader() {
  const [zones, delivery] = await Promise.all([
    getDeliveryZones(),
    getDeliverySettings(),
  ]);
  return <CartDrawer settings={{ zones, ...delivery }} />;
}
