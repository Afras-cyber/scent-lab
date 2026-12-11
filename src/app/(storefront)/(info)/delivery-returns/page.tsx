import { Gift, Truck, Zap } from "lucide-react";
import type { Metadata } from "next";

import { DeliveryFees } from "@/components/info/delivery-fees";
import { fillInfo } from "@/components/info/fill";
import { InfoHeader } from "@/components/info/info-header";
import { InfoSection } from "@/components/info/info-section";
import { WhatsappCta } from "@/components/info/whatsapp-cta";
import { infoConfig } from "@/config";
import {
  getDeliverySettings,
  getDeliveryZones,
} from "@/features/catalog/queries";
import { productTypesText } from "@/features/catalog/product-type";
import { formatLKR } from "@/lib/format";

const page = infoConfig.delivery;

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: "/delivery-returns" },
};

// Fees, free delivery and Flash come from /admin/delivery (cached reads, so
// the page still prerenders and updates when staff save).
export default async function DeliveryReturnsPage() {
  const [zones, settings] = await Promise.all([
    getDeliveryZones(),
    getDeliverySettings(),
  ]);
  const { highlights } = page;
  const flash = settings.flash.enabled && zones.some((z) => z.flashAvailable);

  const cards = [
    { icon: Truck, ...highlights.courier },
    settings.freeDeliveryThreshold !== null && {
      icon: Gift,
      title: fillInfo(highlights.free.title, {
        amount: formatLKR(settings.freeDeliveryThreshold),
      }),
      text: fillInfo(highlights.free.text, {
        types: productTypesText(settings.freeDeliveryTypes),
      }),
    },
    flash && {
      icon: Zap,
      title: highlights.flash.title,
      text: fillInfo(highlights.flash.text, {
        area: settings.flash.pickupArea,
        hours: settings.flash.hours,
      }),
    },
  ].filter((card) => card !== false);
  // Without Flash the page doesn't explain it.
  const sections = page.sections.filter((s) => flash || s.id !== "flash");

  return (
    <div className="container-page flex flex-col gap-6 pt-4 pb-16 lg:gap-10 lg:pt-6 lg:pb-24">
      <InfoHeader
        eyebrow={infoConfig.eyebrow}
        title={page.title}
        intro={page.intro}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
        <article className="flex flex-col gap-10 rounded-[20px] bg-card p-6 shadow-sm sm:p-8 lg:p-10">
          <DeliveryFees zones={zones} showFlash={flash} />
          {sections.map((section) => (
            <InfoSection key={section.id} section={section} />
          ))}
        </article>

        {/* At a glance; first on phones, a sticky column on desktop. */}
        <ul className="grid gap-3 max-lg:order-first sm:grid-cols-2 lg:sticky lg:top-28 lg:grid-cols-1 lg:gap-4">
          {cards.map(({ icon: Icon, title, text }) => (
            <li
              key={title}
              className="flex flex-col gap-2 rounded-[20px] bg-card p-5 shadow-sm"
            >
              <span className="inline-flex size-10 items-center justify-center rounded-full bg-gold/15 text-gold-ink">
                <Icon className="size-5" aria-hidden />
              </span>
              <p className="font-semibold text-heading">{title}</p>
              <p className="text-sm text-muted-foreground">{fillInfo(text)}</p>
            </li>
          ))}
        </ul>
      </div>

      <WhatsappCta />
    </div>
  );
}
