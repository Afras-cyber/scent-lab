import { NextResponse, type NextRequest } from "next/server";

// The config file itself, not "@/config": keeps the rest of the config and
// its Zod schemas out of the proxy bundle.
import { comingSoonConfig } from "@/config/coming-soon.config";
import {
  COMING_SOON_PATH,
  COMING_SOON_REWRITES,
  comingSoonAction,
  isBeforeLaunch,
  isComingSoonHost,
  parseComingSoonHosts,
} from "@/lib/coming-soon";

// Optimistic check only (CLAUDE.md): visitors without a NextAuth session
// cookie go straight to the login page. `requireAdmin()` is the real check.
// A large session may be split into `.0`, `.1` chunks, hence the prefix match.
const SESSION_COOKIE = /^(__Secure-)?authjs\.session-token(\.\d+)?$/;

const comingSoonHosts = parseComingSoonHosts(process.env.COMING_SOON_HOSTS);

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = request.headers.get("host");

  const beforeLaunch = isBeforeLaunch(Date.now(), comingSoonConfig.launchAt);

  // Before launch: the real domain shows only the coming soon page.
  if (beforeLaunch && isComingSoonHost(host, comingSoonHosts)) {
    const action = comingSoonAction(pathname);
    if (action === "rewrite") {
      return NextResponse.rewrite(
        new URL(
          COMING_SOON_REWRITES[pathname] ?? COMING_SOON_PATH,
          request.url,
        ),
      );
    }
    if (action === "redirect") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  } else if (pathname === COMING_SOON_PATH && !beforeLaunch) {
    // After launch the page is gone; its share images below it stay.
    return NextResponse.redirect(new URL("/", request.url));
  } else if (pathname === COMING_SOON_PATH) {
    // Elsewhere it is reachable for previews, but kept out of search.
    const response = NextResponse.next();
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const signedIn = request.cookies
      .getAll()
      .some((c) => SESSION_COOKIE.test(c.name));
    if (!signedIn && pathname !== "/admin/login") {
      const login = new URL("/admin/login", request.url);
      login.searchParams.set("next", pathname + search);
      return NextResponse.redirect(login);
    }
    const response = NextResponse.next();
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  const response = NextResponse.next();
  // The full shop on the Vercel URL stays out of search results: the real
  // domain is the one to index.
  if (host?.endsWith(".vercel.app")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export const config = {
  // Every page and route, but not build assets or files with an extension
  // (images, icons, robots.txt). The sitemap is included: a coming soon host
  // swaps it for one that lists only the home page.
  matcher: [
    "/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)",
    "/sitemap.xml",
  ],
};
