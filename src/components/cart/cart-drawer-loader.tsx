import {
  getDeliveryZones,
  getFreeDeliveryThreshold,
} from "@/features/catalog/queries";

import { CartDrawer } from "./cart-drawer";

/** Loads the (cached) delivery zones and free-delivery threshold for the drawer. */
export async function CartDrawerLoader() {
  const [zones, freeDeliveryThreshold] = await Promise.all([
    getDeliveryZones(),
    getFreeDeliveryThreshold(),
  ]);
  return <CartDrawer settings={{ zones, freeDeliveryThreshold }} />;
}
