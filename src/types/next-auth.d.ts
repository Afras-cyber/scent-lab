import type { DefaultSession } from "next-auth";

import type { AdminRole } from "@/lib/auth/permissions";

declare module "next-auth" {
  interface User {
    role: AdminRole;
  }
  interface Session {
    user: { id: string; role: AdminRole } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    role?: AdminRole;
  }
}
