import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only (CLAUDE.md): visitors without a NextAuth session
// cookie go straight to the login page. `requireAdmin()` is the real check.
// A large session may be split into `.0`, `.1` chunks, hence the prefix match.
const SESSION_COOKIE = /^(__Secure-)?authjs\.session-token(\.\d+)?$/;

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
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

export const config = { matcher: ["/admin", "/admin/:path*"] };
