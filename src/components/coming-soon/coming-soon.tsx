import { MessageCircle } from "lucide-react";
import type { CSSProperties } from "react";

import { InstagramIcon } from "@/components/common/brand-icons";
import { Button } from "@/components/ui/button";
import { comingSoonConfig, siteConfig } from "@/config";
import { cn } from "@/lib/utils";
import { waLink } from "@/lib/whatsapp/link";

const copy = comingSoonConfig;

// Falling gold flakes, spread evenly by index (no randomness, so the server
// and every visit render the same). Odd ones are desktop only.
const FLAKES = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: 2 + ((i * 7) % 5),
  duration: 10 + ((i * 13) % 9),
  delay: -((i * 29) % 18),
  drift: ((i % 5) - 2) * 1.5,
  desktopOnly: i % 2 === 1,
}));

type BaubleProps = {
  /** Gold, emerald or wine. */
  tone: "gold" | "emerald" | "wine";
  /** String length in px. */
  string: number;
  size: number;
  className?: string;
  delay?: number;
};

const TONES = {
  gold: ["#f3e6b0", "#bda23d", "#6e5a17"],
  emerald: ["#5fa58c", "#1f5a4a", "#0b2a22"],
  wine: ["#c65a66", "#7a1f2b", "#3a0c13"],
} as const;

/** A hanging Christmas bauble: thin gold string, cap and a shiny ball. */
function Bauble({ tone, string, size, className, delay = 0 }: BaubleProps) {
  const [light, mid, dark] = TONES[tone];
  const id = `bauble-${tone}-${string}`;
  return (
    <div
      className={cn(
        "absolute top-0 origin-top motion-safe:animate-bauble-swing",
        className,
      )}
      style={{ animationDelay: `${delay}s` }}
    >
      <span
        className="mx-auto block w-px bg-gradient-to-b from-gold/0 via-gold/60 to-gold"
        style={{ height: string }}
      />
      <svg
        width={size}
        height={size * 1.15}
        viewBox="0 0 40 46"
        className="mx-auto block drop-shadow-[0_8px_18px_rgba(0,0,0,0.35)]"
      >
        <defs>
          <radialGradient id={id} cx="35%" cy="35%" r="70%">
            <stop offset="0%" stopColor={light} />
            <stop offset="55%" stopColor={mid} />
            <stop offset="100%" stopColor={dark} />
          </radialGradient>
        </defs>
        <rect x="15" y="0" width="10" height="6" rx="1.5" fill="#bda23d" />
        <circle cx="20" cy="26" r="19" fill={`url(#${id})`} />
        <path
          d="M4 24 Q20 30 36 24"
          stroke="#f3e6b0"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          fill="none"
        />
        <ellipse cx="13" cy="18" rx="4" ry="2.5" fill="#fff" opacity="0.35" />
      </svg>
    </div>
  );
}

/** A four-point gold sparkle that twinkles. */
function Sparkle({
  className,
  size,
  delay,
}: {
  className: string;
  size: number;
  delay: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={cn(
        "absolute text-gold motion-safe:animate-twinkle",
        className,
      )}
      style={{ animationDelay: `${delay}s` }}
    >
      <path
        fill="currentColor"
        d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z"
      />
    </svg>
  );
}

/**
 * The pre-launch page: deep green with gold snow, hanging baubles and
 * sparkles around the logo, the New Year message and ways to reach the
 * shop meanwhile. Server-rendered; all motion is CSS and stops for reduced
 * motion.
 */
export function ComingSoon() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-brand-gradient text-brand-foreground">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {/* Soft gold light behind the logo and at the bottom corners. */}
        <div className="absolute top-[18%] left-1/2 size-[520px] -translate-x-1/2 rounded-full bg-gold/15 blur-[120px] lg:size-[720px]" />
        <div className="absolute -bottom-40 -left-32 size-96 rounded-full bg-gold/10 blur-3xl" />
        <div className="absolute -right-32 -bottom-40 size-96 rounded-full bg-[#7a1f2b]/20 blur-3xl" />

        {FLAKES.map((f, i) => (
          <span
            key={i}
            className={cn(
              "absolute -top-8 rounded-full bg-[#f3e6b0] shadow-[0_0_6px_1px_rgb(189_162_61/0.7)] will-change-transform motion-safe:animate-snow-fall motion-reduce:hidden",
              f.desktopOnly && "max-sm:hidden",
            )}
            style={
              {
                left: `${f.left}%`,
                width: f.size,
                height: f.size,
                opacity: 0.35 + (f.size - 2) * 0.12,
                animationDuration: `${f.duration}s`,
                animationDelay: `${f.delay}s`,
                "--drift": `${f.drift}rem`,
              } as CSSProperties
            }
          />
        ))}

        {/* Baubles: one each side on phones, three each side from tablets. */}
        <Bauble tone="gold" string={70} size={34} className="left-[6%]" />
        <Bauble
          tone="wine"
          string={150}
          size={44}
          className="left-[13%] max-md:hidden"
          delay={-2}
        />
        <Bauble
          tone="emerald"
          string={40}
          size={30}
          className="left-[20%] max-lg:hidden"
          delay={-4}
        />
        <Bauble
          tone="emerald"
          string={55}
          size={30}
          className="right-[7%]"
          delay={-1}
        />
        <Bauble
          tone="gold"
          string={170}
          size={48}
          className="right-[14%] max-md:hidden"
          delay={-3}
        />
        <Bauble
          tone="wine"
          string={90}
          size={32}
          className="right-[21%] max-lg:hidden"
          delay={-5}
        />

        <Sparkle className="top-[22%] left-[10%]" size={18} delay={0} />
        <Sparkle className="top-[58%] left-[6%]" size={12} delay={1.2} />
        <Sparkle className="top-[30%] right-[9%]" size={14} delay={0.6} />
        <Sparkle className="top-[70%] right-[12%]" size={20} delay={1.8} />
        <Sparkle
          className="top-[12%] left-[38%] max-sm:hidden"
          size={10}
          delay={2.4}
        />
        <Sparkle
          className="bottom-[14%] left-[30%] max-sm:hidden"
          size={12}
          delay={0.9}
        />
      </div>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 pt-28 pb-10 text-center sm:px-8 lg:pt-24">
        {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, nothing to optimise */}
        <img
          src={siteConfig.brand.logo.fullDark}
          alt={siteConfig.legalName}
          width={1366}
          height={590}
          fetchPriority="high"
          className="h-auto w-56 sm:w-72 lg:w-80"
        />

        <span className="mt-8 rounded-full border border-gold/40 bg-white/5 px-4 py-1.5 text-[11px] font-semibold tracking-[0.2em] text-gold uppercase sm:mt-10">
          {copy.eyebrow}
        </span>

        <h1 className="mt-5 text-[34px] leading-[1.1] text-brand-foreground sm:text-5xl lg:text-[64px]">
          {copy.heading}
        </h1>

        <p className="mt-5 max-w-xl text-[15px] text-brand-foreground/75 sm:text-lg">
          {copy.text}
        </p>

        <div aria-hidden className="mt-8 flex items-center gap-3">
          <span className="h-px w-14 bg-gradient-to-r from-transparent to-gold sm:w-20" />
          <svg viewBox="0 0 24 24" className="size-4 text-gold">
            <path
              fill="currentColor"
              d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z"
            />
          </svg>
          <span className="h-px w-14 bg-gradient-to-l from-transparent to-gold sm:w-20" />
        </div>

        <p className="mt-4 font-serif text-lg tracking-[0.08em] text-gold sm:text-xl">
          {copy.launch}
        </p>

        <div className="mt-8 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
          <Button asChild variant="gold" size="lg" className="w-full sm:w-auto">
            <a
              href={waLink(copy.whatsappMessage)}
              target="_blank"
              rel="noopener"
            >
              <MessageCircle className="size-5" aria-hidden />
              {copy.whatsapp}
            </a>
          </Button>
          {siteConfig.social.instagram && (
            <Button
              asChild
              size="lg"
              className="w-full border border-white/20 bg-white/5 text-brand-foreground hover:bg-white/10 sm:w-auto"
            >
              <a
                href={siteConfig.social.instagram}
                target="_blank"
                rel="noopener"
              >
                <InstagramIcon className="size-5" aria-hidden />
                {copy.instagram}
              </a>
            </Button>
          )}
        </div>
      </div>

      <footer className="px-5 pb-6 text-center text-xs tracking-wide text-brand-foreground/55 sm:pb-8 sm:text-sm">
        {copy.footer}
        <span className="max-sm:hidden"> · </span>
        <span className="block sm:inline">{siteConfig.legalName}</span>
      </footer>
    </main>
  );
}
