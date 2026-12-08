import { infoConfig } from "@/config";
import type { DeliveryZone } from "@/features/catalog/types";
import { formatLKR } from "@/lib/format";

const copy = infoConfig.delivery.fees;

/** Every active district with its courier fee and time (staff edit these). */
export function DeliveryFees({
  zones,
  showFlash,
}: {
  zones: DeliveryZone[];
  /** Flash is switched on, so show which districts have it. */
  showFlash: boolean;
}) {
  return (
    <section
      id="fees"
      aria-labelledby="fees-title"
      className="flex scroll-mt-28 flex-col gap-3"
    >
      <h2
        id="fees-title"
        className="font-serif text-xl text-heading sm:text-2xl"
      >
        {copy.title}
      </h2>
      <p className="leading-relaxed text-foreground">{copy.text}</p>
      <div className="-mx-2 overflow-x-auto px-2">
        <table className="w-full min-w-[20rem] text-left text-sm">
          <thead className="border-b text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
            <tr>
              <th scope="col" className="py-2.5 pr-3 font-semibold">
                {copy.district}
              </th>
              <th scope="col" className="py-2.5 pr-3 font-semibold">
                {copy.fee}
              </th>
              <th scope="col" className="py-2.5 pr-3 font-semibold">
                {copy.time}
              </th>
              {showFlash && (
                <th scope="col" className="py-2.5 font-semibold">
                  {copy.flash}
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y">
            {zones.map((zone) => (
              <tr key={zone.district}>
                <th
                  scope="row"
                  className="py-2.5 pr-3 font-medium text-heading"
                >
                  {zone.district}
                </th>
                <td className="py-2.5 pr-3 tabular-nums">
                  {zone.fee === 0 ? (
                    <span className="font-semibold text-whatsapp">
                      {copy.free}
                    </span>
                  ) : (
                    formatLKR(zone.fee)
                  )}
                </td>
                <td className="py-2.5 pr-3 text-muted-foreground">
                  {zone.estimatedDays}
                </td>
                {showFlash && (
                  <td className="py-2.5 text-muted-foreground">
                    {zone.flashAvailable ? copy.flashYes : copy.flashNo}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
