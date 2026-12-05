// A closed offer bar stays closed in this browser until the offer changes:
// localStorage keeps "<offer id>:<updated_at>", so editing the offer or
// starting another shows the bar again.
//
// No flash and no <script> inside React: a static script in the root
// layout's <head> (like the theme script in lib/theme.ts) copies the saved
// key onto <html data-offer-closed> before first paint, and the bar renders a
// <style> rule that hides it only when that attribute holds its own key.
// Storage can be missing or throw, in which case the bar simply shows.

export const OFFER_CLOSED_KEY = "ayad:offer-closed";
export const OFFER_CLOSED_ATTR = "data-offer-closed";

export function offerCloseKey(offer: { id: string; updatedAt: string }) {
  return `${offer.id}:${offer.updatedAt}`;
}

/** For the root layout's <head>: marks <html> with the closed offer's key. */
export const offerClosedInitScript = `(function(){try{var k=localStorage.getItem(${JSON.stringify(
  OFFER_CLOSED_KEY,
)});if(k)document.documentElement.setAttribute(${JSON.stringify(
  OFFER_CLOSED_ATTR,
)},k)}catch(e){}})()`;

/** Hides the bar (marked `data-offer-bar`) once this key is the closed one. */
export function offerHiddenCss(key: string): string {
  return `html[${OFFER_CLOSED_ATTR}=${JSON.stringify(key)}] [data-offer-bar]{display:none}`;
}

export function closeOffer(key: string) {
  document.documentElement.setAttribute(OFFER_CLOSED_ATTR, key);
  try {
    localStorage.setItem(OFFER_CLOSED_KEY, key);
  } catch {
    // Closed for this page view only.
  }
}
