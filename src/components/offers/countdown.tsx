"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useNow } from "@/features/offers/clock";
import { formatCountdown } from "@/features/offers/countdown";
import { cn } from "@/lib/utils";

/**
 * "Ends in 2d 01h 00m", ticking. `template` holds a {time} token. An
 * invisible placeholder keeps the width until hydration. When the offer ends
 * the line disappears and the page refreshes, so prices go back to normal.
 */
export function Countdown({
  endsAt,
  template,
  className,
  timeClassName,
}: {
  endsAt: string;
  template: string;
  className?: string;
  /** For the time itself; `data-final-day` is set in the last 24 hours. */
  timeClassName?: string;
}) {
  const router = useRouter();
  const now = useNow();
  const time = now === null ? null : formatCountdown(endsAt, now);
  const ended = now !== null && time === null;
  const finalDay = now !== null && Date.parse(endsAt) - now < 86_400_000;

  useEffect(() => {
    if (ended) router.refresh();
  }, [ended, router]);

  if (ended) return null;
  const [before, after = ""] = template.split("{time}");
  return (
    <span className={className}>
      {before}
      <time
        role="timer"
        dateTime={endsAt}
        data-final-day={finalDay || undefined}
        className={cn(
          "tabular-nums",
          time === null && "opacity-0",
          timeClassName,
        )}
      >
        {time ?? "0d 00h 00m"}
      </time>
      {after}
    </span>
  );
}
