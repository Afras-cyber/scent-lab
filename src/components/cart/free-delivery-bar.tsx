import { Truck } from "lucide-react";

import { checkoutConfig } from "@/config";
import { formatLKR } from "@/lib/format";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = checkoutConfig.freeDelivery;

/** Green band under the drawer title: progress towards free delivery. */
export function FreeDeliveryBar({
  subtotal,
  threshold,
}: {
  subtotal: number;
  threshold: number;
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
          : fillMessage(copy.remaining, {
              amount: formatLKR(threshold - subtotal),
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
