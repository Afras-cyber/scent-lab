import { MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { infoConfig } from "@/config";
import { waLink } from "@/lib/whatsapp/link";

import { fillInfo } from "./fill";

const copy = infoConfig.whatsappCta;

/** Dark green card at the end of every help page: ask us on WhatsApp. */
export function WhatsappCta() {
  return (
    <section
      aria-labelledby="whatsapp-cta-title"
      className="flex flex-col items-start gap-4 rounded-[20px] bg-brand-gradient p-6 text-brand-foreground sm:p-8 lg:flex-row lg:items-center lg:justify-between lg:p-10"
    >
      <div className="flex max-w-xl flex-col gap-2">
        <h2
          id="whatsapp-cta-title"
          className="text-2xl text-brand-foreground lg:text-3xl"
        >
          {copy.title}
        </h2>
        <p className="text-sm text-brand-foreground/80 lg:text-base">
          {fillInfo(copy.text)}
        </p>
      </div>
      <Button asChild variant="whatsapp" size="lg">
        <a
          href={waLink(copy.message)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle aria-hidden />
          {copy.button}
        </a>
      </Button>
    </section>
  );
}
