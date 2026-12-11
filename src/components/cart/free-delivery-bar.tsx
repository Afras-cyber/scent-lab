import { Truck } from "lucide-react";

import { checkoutConfig } from "@/config";
import type { ProductType } from "@/config/schema";
import { productTypesText } from "@/features/catalog/product-type";
import { formatLKR } from "@/lib/format";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = checkoutConfig.freeDelivery;

/**
 * Green band under the drawer title: progress towards free delivery.
 * `subtotal` counts only the lines of `types` (see `freeDeliverySubtotal`).
 */
export function FreeDeliveryBar({
  subtotal,
  threshold,
  types,
}: {
  subtotal: number;
  threshold: number;
  types: readonly ProductType[];
}) {
  const unlocked = subtotal >= threshold;
  const progress = threshold > 0 ? Math.min(1, subtotal / threshold) : 1;

  return (
    <div className="flex flex-col gap-2.5 bg-whatsapp-soft px-5 py-3.5 text-whatsapp sm:px-6">
      <p
        className="flex items-center gap-2 text-sm font-semibold"
        aria-live="polite"
      >
        <Truck className="size-[18px] shrink-0" aria-hidden />
        {unlocked
          ? copy.unlocked
          : fillMessage(subtotal > 0 ? copy.remaining : copy.noneCounted, {
              amount: formatLKR(
                subtotal > 0 ? threshold - subtotal : threshold,
              ),
              types: productTypesText(types),
            })}
      </p>
      <span
        className="block h-1.5 overflow-hidden rounded-full bg-whatsapp/15"
        aria-hidden
      >
        <span
          className="block h-full rounded-full bg-whatsapp transition-[width] duration-500"
          style={{ width: `${progress * 100}%` }}
        />
      </span>
    </div>
  );
}
