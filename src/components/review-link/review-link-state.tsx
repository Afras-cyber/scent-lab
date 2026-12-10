import { CircleCheck, Clock, Link2Off, MessageCircle } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { reviewsConfig } from "@/config";
import { waLink } from "@/lib/whatsapp/link";

const copy = reviewsConfig.link.states;

const ICONS = {
  expired: Link2Off,
  notDelivered: Clock,
  allDone: CircleCheck,
} as const;

/** The review page when there is nothing to fill in. */
export function ReviewLinkState({ kind }: { kind: keyof typeof ICONS }) {
  const Icon = ICONS[kind];
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-[20px] bg-card px-6 py-10 text-center shadow-sm">
      <span className="grid size-14 place-items-center rounded-full bg-gold/15 text-gold-ink">
        <Icon className="size-7" aria-hidden />
      </span>
      <h1 className="text-2xl">{copy[kind].title}</h1>
      <p className="text-[15px] text-muted-foreground">{copy[kind].text}</p>
      <div className="mt-2 flex w-full flex-col gap-2">
        {kind === "expired" && (
          <Button asChild variant="whatsapp">
            <a
              href={waLink(copy.whatsappMessage)}
              target="_blank"
              rel="noopener"
            >
              <MessageCircle aria-hidden />
              {copy.whatsapp}
            </a>
          </Button>
        )}
        <Button asChild variant={kind === "expired" ? "outline" : "gold"}>
          <Link href="/shop">{copy.shop}</Link>
        </Button>
      </div>
    </div>
  );
}
