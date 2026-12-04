import type { DeliverySettings, DeliveryZone } from "../catalog/types";

/** One variant in the cart, with live price and stock. Prices in whole rupees. */
export type CartItem = {
  variantId: string;
  label: string;
  price: number;
  compareAt: number | null;
  stock: number;
  product: {
    slug: string;
    name: string;
    image: { src: string; alt: string };
    /** Up to three note names, e.g. ["Oud", "Amber", "Musk"]. */
    notes: string[];
  };
};

/** `/api/cart` response. Variants that are gone or inactive are left out. */
export type CartDetails = {
  items: CartItem[];
  /** `null` when free delivery is switched off. */
  freeDeliveryThreshold: number | null;
};

/** Delivery data the cart and checkout need, loaded on the server. */
export type CheckoutSettings = DeliverySettings & {
  zones: DeliveryZone[];
};
