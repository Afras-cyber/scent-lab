"use client";

import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";
import { Suspense, useSyncExternalStore } from "react";

import { featuresConfig } from "@/config";
import { cn } from "@/lib/utils";

const { snow } = featuresConfig;
const from = Date.parse(snow.from);
const until = Date.parse(snow.until);

// The season is checked once on load; nobody keeps a tab open past it.
const noop = () => () => {};
const inSeason = () => snow.enabled && Date.now() >= from && Date.now() < until;
// Nothing on the server: the shell stays static and the date is the visitor's.
const serverSnapshot = () => false;

type Layer = "far" | "mid" | "near";

// Three depths for a parallax feel: small slow dots far away, larger dots in
// the middle and a few snowflakes close up. Spread by index (no randomness,
// so every visit looks the same). Odd ones are desktop only.
const FLAKES = Array.from({ length: 56 }, (_, i) => {
  const layer: Layer = i % 7 === 0 ? "near" : i % 3 === 0 ? "mid" : "far";
  const base = { far: 20, mid: 14, near: 10 }[layer];
  return {
    layer,
    left: (i * 23 + 7) % 100,
    gold: i % 4 < 2,
    size: {
      far: 3 + (i % 2),
      mid: 5 + (i % 3),
      near: 16 + (i % 4) * 2,
    }[layer],
    duration: base + ((i * 7) % 7),
    delay: -((i * 13) % (base + 6)),
    drift: ((i % 5) - 2) * 1.2,
    sway: 0.5 + ((i * 3) % 4) * 0.35,
    swayDuration: 3 + ((i * 5) % 4),
    desktopOnly: i % 2 === 1,
  };
});

/** A six-point snowflake, white or pale gold, outlined so it reads on cream. */
function Flake({
  size,
  duration,
  gold,
}: {
  size: number;
  duration: number;
  gold: boolean;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={cn(
        "block drop-shadow-[0_0_1px_rgb(110_90_23/0.7)] motion-safe:animate-snow-spin",
        gold ? "text-[#f3e6b0]" : "text-white",
      )}
      style={{ animationDuration: `${duration * 1.4}s` }}
    >
      <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
        <path d="M9.5 3.8 12 6l2.5-2.2M9.5 20.2 12 18l2.5 2.2M4.2 10.2l3.1-.7-1-3M19.8 13.8l-3.1.7 1 3M4.2 13.8l3.1.7-1 3M19.8 10.2l-3.1-.7 1-3" />
      </g>
    </svg>
  );
}

/**
 * Gentle falling snow over the storefront while `featuresConfig.snow` is in
 * season. CSS only (each flake falls and sways), see-through to clicks,
 * hidden for reduced motion and on checkout.
 */
export function SeasonSnow() {
  // usePathname suspends on routes with params unknown at build time (e.g.
  // /order-success/[code]); the snow renders nothing on the server anyway.
  return (
    <Suspense fallback={null}>
      <Snowfall />
    </Suspense>
  );
}

function Snowfall() {
  const show = useSyncExternalStore(noop, inSeason, serverSnapshot);
  const pathname = usePathname();
  if (!show || pathname.startsWith("/checkout")) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[45] overflow-hidden motion-safe:animate-fade-in motion-reduce:hidden"
    >
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className={cn(
            "absolute -top-6 will-change-transform motion-safe:animate-snow-fall",
            f.desktopOnly && "max-sm:hidden",
          )}
          style={
            {
              left: `${f.left}%`,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--drift": `${f.drift}rem`,
            } as CSSProperties
          }
        >
          <span
            className="block motion-safe:animate-snow-sway"
            style={
              {
                animationDuration: `${f.swayDuration}s`,
                "--sway": `${f.sway}rem`,
              } as CSSProperties
            }
          >
            {f.layer === "near" ? (
              <span className="block opacity-90">
                <Flake size={f.size} duration={f.duration} gold={f.gold} />
              </span>
            ) : (
              <span
                className={cn(
                  // A thin gold ring and soft shadow keep white dots visible
                  // on the cream pages as well as on the dark green.
                  "block rounded-full shadow-[0_0_0_1px_rgb(189_162_61/0.45),0_1px_4px_rgb(36_53_51/0.35),0_0_8px_rgb(189_162_61/0.45)]",
                  f.gold ? "bg-[#fbf3d5]" : "bg-white",
                  f.layer === "far" ? "opacity-70" : "opacity-95",
                )}
                style={{ width: f.size, height: f.size }}
              />
            )}
          </span>
        </span>
      ))}
    </div>
  );
}
