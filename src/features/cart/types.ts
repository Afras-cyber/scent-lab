import type { ProductType } from "@/config/schema";

/** One variant in the cart, with live price and stock. Prices in whole rupees. */
export type CartItem = {
  variantId: string;
  label: string;
  /** What it costs now, with the best live offer (as `create_order` charges). */
  price: number;
  /** Struck-through "was" price: the list price under an offer, else compare-at. */
  compareAt: number | null;
  /** Price before offers; above `price` while an offer applies. */
  listPrice: number;
  /** The offer that lowered the price, if any. */
  offerTitle: string | null;
  stock: number;
  product: {
    slug: string;
    name: string;
    /** Decides whether the line counts towards free delivery. */
    type: ProductType;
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
  /** Product types whose lines count towards the threshold. */
  freeDeliveryTypes: ProductType[];
};
