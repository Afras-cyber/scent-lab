// Pre-launch gate (src/proxy.ts). Hosts listed in COMING_SOON_HOSTS (e.g.
// "ayadscentlab.com,www.ayadscentlab.com") show the coming soon page; every
// other host (the Vercel URL, localhost) serves the full shop. The gate ends
// by itself at `comingSoonConfig.launchAt`; deleting the variable afterwards
// is only cleanup. Unset or empty means off.

export const COMING_SOON_PATH = "/coming-soon";

/** Paths a coming soon host serves from the coming soon segment instead. */
export const COMING_SOON_REWRITES: Record<string, string> = {
  "/": COMING_SOON_PATH,
  // Lists only the home page, so search engines aren't sent to closed pages.
  "/sitemap.xml": `${COMING_SOON_PATH}/sitemap.xml`,
};

// The site-wide share cards (app/opengraph-image.tsx, twitter-image.tsx),
// served with or without a hash suffix.
const SHARE_IMAGE = /^\/(opengraph|twitter)-image(-[\w-]+)?$/;

/** True until the launch moment (`launchAt` is an ISO timestamp with offset). */
export function isBeforeLaunch(now: number, launchAt: string) {
  return now < Date.parse(launchAt);
}

/** Parses the comma list into lowercase host names. */
export function parseComingSoonHosts(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
}

/** `host` may carry a port ("localhost:3000"); it is ignored. */
export function isComingSoonHost(host: string | null, hosts: string[]) {
  if (!host || hosts.length === 0) return false;
  return hosts.includes(host.toLowerCase().replace(/:\d+$/, ""));
}

/**
 * What the gate does with a path on a coming soon host:
 * - `rewrite`: the home page and sitemap come from the coming soon segment
 *   (`COMING_SOON_REWRITES`), URL unchanged;
 * - `pass`: staff panel, API routes (invoice links in WhatsApp), share
 *   images and the coming soon segment itself (its own share card) keep
 *   working;
 * - `redirect`: every other page goes to the home page.
 */
export function comingSoonAction(
  pathname: string,
): "rewrite" | "pass" | "redirect" {
  if (pathname in COMING_SOON_REWRITES) return "rewrite";
  if (
    pathname === COMING_SOON_PATH ||
    pathname.startsWith(`${COMING_SOON_PATH}/`) ||
    SHARE_IMAGE.test(pathname) ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/api/")
  ) {
    return "pass";
  }
  return "redirect";
}
