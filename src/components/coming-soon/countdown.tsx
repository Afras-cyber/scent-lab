"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { comingSoonConfig } from "@/config";

const copy = comingSoonConfig.countdown;
const launch = Date.parse(comingSoonConfig.launchAt);

// One clock for the page, ticking once a second while something listens.
function subscribe(onTick: () => void) {
  const id = window.setInterval(onTick, 1000);
  return () => window.clearInterval(id);
}

// Whole seconds, so the snapshot only changes once a second.
const secondsLeft = () => Math.max(0, Math.ceil((launch - Date.now()) / 1000));

// The page is prerendered: the server shows dashes, the browser fills in.
const serverSnapshot = () => null;

function split(total: number) {
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor(total / 3600) % 24,
    minutes: Math.floor(total / 60) % 60,
    seconds: total % 60,
  };
}

const UNITS = ["days", "hours", "minutes", "seconds"] as const;

/**
 * Days, hours, minutes and seconds to `comingSoonConfig.launchAt`. At zero
 * it reloads once: from then on src/proxy.ts serves the shop instead. If the
 * page opens at zero it shows the open message and a link instead.
 */
export function Countdown() {
  const left = useSyncExternalStore(subscribe, secondsLeft, serverSnapshot);
  const live = left === 0;
  // Reload only after watching it reach zero here: a visitor whose clock runs
  // ahead of the server would otherwise reload in a loop.
  const counted = useRef(false);

  useEffect(() => {
    if (left) counted.current = true;
    else if (live && counted.current) window.location.reload();
  }, [left, live]);

  if (live) {
    return (
      <div className="flex flex-col items-center gap-3">
        <p className="font-serif text-2xl text-gold sm:text-3xl lg:text-5xl">
          {copy.live}
        </p>
        <Button asChild variant="gold">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full load, so the proxy serves the shop */}
          <a href="/">{copy.liveCta}</a>
        </Button>
      </div>
    );
  }

  const parts = left === null ? null : split(left);
  // Read out to the minute, not every second.
  const spoken = parts
    ? `${parts.days} ${copy.units.days}, ${parts.hours} ${copy.units.hours}, ${parts.minutes} ${copy.units.minutes}`
    : "";

  return (
    <div role="timer" aria-live="off" aria-label={copy.label}>
      <p className="sr-only">{spoken}</p>
      <ol aria-hidden className="grid grid-cols-4 gap-2 sm:gap-3 lg:gap-4">
        {UNITS.map((unit) => (
          <li
            key={unit}
            className="flex w-[60px] flex-col items-center rounded-xl border border-gold/30 bg-white/[0.06] px-1.5 py-2 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] backdrop-blur-sm sm:w-[84px] sm:rounded-2xl sm:py-3 lg:w-[clamp(100px,14dvh,132px)] lg:rounded-[20px] lg:py-[clamp(14px,2.2dvh,22px)]"
          >
            <span className="font-serif text-2xl leading-none text-gold tabular-nums sm:text-4xl lg:text-[clamp(40px,6.5dvh,60px)]">
              {parts ? String(parts[unit]).padStart(2, "0") : "--"}
            </span>
            <span className="mt-1.5 text-[9px] font-semibold tracking-[0.16em] text-brand-foreground/65 uppercase sm:text-[10px] lg:mt-2.5 lg:text-xs">
              {copy.units[unit]}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
