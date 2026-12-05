"use client";

import { MessageCircle, RotateCw } from "lucide-react";

import { StatusPage } from "@/components/errors/status-page";
import { Button } from "@/components/ui/button";
import { errorsConfig } from "@/config";
import { waLink } from "@/lib/whatsapp/link";

const copy = errorsConfig.error;

// A storefront page failed to render (usually the catalog couldn't be read).
// The header and footer stay; retry re-fetches the page.
export default function StorefrontError({ retry }: { retry: () => void }) {
  return (
    <StatusPage eyebrow={copy.eyebrow} heading={copy.heading} text={copy.text}>
      <Button type="button" variant="gold" size="lg" onClick={() => retry()}>
        <RotateCw aria-hidden />
        {copy.retry}
      </Button>
      <Button asChild variant="whatsapp" size="lg">
        <a href={waLink()} target="_blank" rel="noopener noreferrer">
          <MessageCircle aria-hidden />
          {copy.whatsapp}
        </a>
      </Button>
    </StatusPage>
  );
}
