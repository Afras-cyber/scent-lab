import type { PaymentMethod, ProductType } from "@/config/schema";

import type { DeliverySettings, DeliveryZone } from "../catalog/types";

export type CheckoutDeliveryMethod = "courier" | "flash";

/**
 * Whether Flash delivery can be picked: switched on by staff and enabled for
 * the district. `null` when no district is chosen yet.
 */
export function flashAvailability(
  settings: DeliverySettings,
  zone: DeliveryZone | undefined,
): boolean | null {
  if (!settings.flash.enabled) return false;
  return zone ? zone.flashAvailable : null;
}

/**
 * What counts towards free delivery, mirroring `create_order`: the lines whose
 * product type staff ticked (decants by default). Other lines still ship free
 * once these reach the minimum.
 */
export function freeDeliverySubtotal(
  lines: readonly {
    productType: ProductType;
    price: number;
    quantity: number;
  }[],
  types: readonly ProductType[],
): number {
  return lines.reduce(
    (sum, l) =>
      types.includes(l.productType) ? sum + l.price * l.quantity : sum,
    0,
  );
}

/**
 * The delivery fee the checkout shows, mirroring `create_order` (which has the
 * final say): Flash is free (the customer pays the rider), courier is the
 * district's fee unless free delivery is on and the counted subtotal
 * (`freeDeliverySubtotal`) reaches it.
 * `null` when the courier fee depends on a district that isn't chosen yet.
 */
export function deliveryFee({
  method,
  zone,
  subtotal,
  freeDeliveryThreshold,
}: {
  method: CheckoutDeliveryMethod;
  zone: DeliveryZone | undefined;
  subtotal: number;
  freeDeliveryThreshold: number | null;
}): number | null {
  if (method === "flash") return 0;
  if (freeDeliveryThreshold !== null && subtotal >= freeDeliveryThreshold) {
    return 0;
  }
  return zone ? zone.fee : null;
}

/**
 * Handling charges, mirroring `create_order`: added to Cash on Delivery
 * orders while staff have them on, whatever the delivery fee. `0` otherwise,
 * including before a payment method is picked.
 */
export function handlingFee({
  paymentMethod,
  settings,
}: {
  paymentMethod: PaymentMethod | undefined;
  settings: Pick<DeliverySettings, "codHandlingFee">;
}): number {
  return paymentMethod === "cod" ? (settings.codHandlingFee ?? 0) : 0;
}
