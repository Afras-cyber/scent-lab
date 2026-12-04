import "server-only";

import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";

import { env } from "@/lib/env";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

import { checkAdminCredentials } from "./credentials";

// Admin sign-in (spec §9): NextAuth v5, email + password against
// `admin_users`, JWT session in an httpOnly cookie with the role in it.
// The session only says who signed in; `requireAdmin()` re-checks the
// account in the database on every request.

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(1).max(200),
});

export class RateLimitedSignin extends CredentialsSignin {
  override code = "rate_limited";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: env.AUTH_SECRET,
  // Vercel and `next dev` set the host; there is no other proxy in front.
  trustHost: true,
  session: { strategy: "jwt", maxAge: 12 * 60 * 60 },
  pages: { signIn: "/admin/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const ip = getClientIp(request.headers);
        if (!(await rateLimit("adminLogin", ip)).ok) {
          throw new RateLimitedSignin();
        }
        return checkAdminCredentials(parsed.data.email, parsed.data.password);
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
        token.role = user.role;
        // Sign-in time (ms), kept as the token refreshes: `requireAdmin`
        // refuses sessions older than the account's last password change.
        token.authAt = Date.now();
      }
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      if (token.role) session.user.role = token.role;
      session.user.authAt = token.authAt ?? 0;
      return session;
    },
  },
});
