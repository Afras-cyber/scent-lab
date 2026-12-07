import type { Metadata } from "next";
import Link from "next/link";

import { StatusPage } from "@/components/errors/status-page";
import { StorefrontShell } from "@/components/layout/storefront-shell";
import { Button } from "@/components/ui/button";
import { errorsConfig } from "@/config";

const copy = errorsConfig.notFound;

export const metadata: Metadata = { title: copy.title };

// Unknown URLs and notFound() from storefront pages. It renders outside the
// storefront layout, so it brings the chrome itself. Admin pages have their
// own (admin/(panel)/not-found.tsx).
export default function NotFound() {
  return (
    <StorefrontShell>
      <StatusPage
        eyebrow={copy.eyebrow}
        heading={copy.heading}
        text={copy.text}
      >
        <Button asChild variant="gold" size="lg">
          <Link href="/shop">{copy.shop}</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/">{copy.home}</Link>
        </Button>
      </StatusPage>
    </StorefrontShell>
  );
}
