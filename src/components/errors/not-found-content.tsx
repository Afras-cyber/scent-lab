import Link from "next/link";

import { StatusPage } from "@/components/errors/status-page";
import { Button } from "@/components/ui/button";
import { errorsConfig } from "@/config";

const copy = errorsConfig.notFound;

// The storefront 404 body, shared by app/not-found.tsx (unknown URLs) and
// (storefront)/not-found.tsx (notFound() from a storefront page).
export function NotFoundContent() {
  return (
    <StatusPage eyebrow={copy.eyebrow} heading={copy.heading} text={copy.text}>
      <Button asChild variant="gold" size="lg">
        <Link href="/shop">{copy.shop}</Link>
      </Button>
      <Button asChild variant="outline" size="lg">
        <Link href="/">{copy.home}</Link>
      </Button>
    </StatusPage>
  );
}
