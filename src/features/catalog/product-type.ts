import { productConfig } from "@/config";
import type { ProductType } from "@/config/schema";

export const PRODUCT_TYPES = Object.keys(productConfig.types) as ProductType[];

/** "Decant", "Full bottle", … */
export function productTypeLabel(type: ProductType): string {
  return productConfig.types[type].label;
}

/** The types in a sentence: "decants", "decants or miniatures". */
export function productTypesText(types: readonly ProductType[]): string {
  return new Intl.ListFormat("en", { type: "disjunction" }).format(
    PRODUCT_TYPES.filter((t) => types.includes(t)).map(
      (t) => productConfig.types[t].plural,
    ),
  );
}
