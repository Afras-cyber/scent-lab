// Pre-launch gate (src/proxy.ts). Hosts listed in COMING_SOON_HOSTS (e.g.
// "ayadscentlab.com,www.ayadscentlab.com") show the coming soon page; every
// other host (the Vercel URL, localhost) serves the full shop. Unset or empty
// means off: delete the variable and redeploy on launch day.

export const COMING_SOON_PATH = "/coming-soon";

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
 * - `rewrite`: the home page shows the coming soon page, URL unchanged;
 * - `pass`: staff panel, API routes (invoice links in WhatsApp) and the
 *   coming soon page itself keep working;
 * - `redirect`: every other page goes to the home page.
 */
export function comingSoonAction(
  pathname: string,
): "rewrite" | "pass" | "redirect" {
  if (pathname === "/") return "rewrite";
  if (
    pathname === COMING_SOON_PATH ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/api/")
  ) {
    return "pass";
  }
  return "redirect";
}
