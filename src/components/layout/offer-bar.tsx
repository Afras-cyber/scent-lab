import { OfferBarView } from "@/components/offers/offer-bar-view";
import { offerBadge, offerHref } from "@/features/offers/display";
import { offerCloseKey } from "@/features/offers/dismiss";
import { getBarOffer } from "@/features/offers/queries";

/**
 * The strip above the top bar while an offer runs: the highest-priority live
 * offer marked "Show in offer bar". Nothing renders when there is none.
 */
export async function OfferBar() {
  const offer = await getBarOffer();
  if (!offer) return null;
  const closeKey = offerCloseKey(offer);

  return (
    <OfferBarView
      badge={offerBadge(offer)}
      title={offer.title}
      endsAt={offer.endsAt}
      href={offerHref(offer)}
      closeKey={closeKey}
    />
  );
}
