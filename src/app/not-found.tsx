import type { Metadata } from "next";

import { NotFoundContent } from "@/components/errors/not-found-content";
import { StorefrontShell } from "@/components/layout/storefront-shell";
import { errorsConfig } from "@/config";

export const metadata: Metadata = { title: errorsConfig.notFound.title };

// Unknown URLs. They render outside the storefront layout, so this page
// brings the chrome itself. notFound() from a storefront page uses
// (storefront)/not-found.tsx instead, and the admin panel has its own
// (admin/(panel)/not-found.tsx).
export default function NotFound() {
  return (
    <StorefrontShell>
      <NotFoundContent />
    </StorefrontShell>
  );
}
