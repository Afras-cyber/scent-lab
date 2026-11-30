import type { DeliveryZone } from "../catalog/types";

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
  freeDeliveryThreshold: number;
};

/** Delivery data the checkout form needs, loaded on the server. */
export type CheckoutSettings = {
  zones: DeliveryZone[];
  freeDeliveryThreshold: number;
};
