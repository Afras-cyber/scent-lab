import Image from "next/image";
import Link from "next/link";

import { siteConfig } from "@/config";
import { cn } from "@/lib/utils";

const { logo } = siteConfig.brand;
// The compact lockup's viewBox (1236 × 344): AYAD + bottle.
const WIDTH = 1236;
const HEIGHT = 344;

/**
 * The AYAD logo (AYAD + bottle), linking home. Size it with a height class on
 * `className` (e.g. `h-8`); the width follows. `surface` is what it sits on:
 * "dark" for the always-green header, footer and admin, "auto" for surfaces
 * that follow the light/dark theme.
 */
export function Logo({
  className,
  href = "/",
  surface = "dark",
}: {
  className?: string;
  href?: string;
  surface?: "dark" | "auto";
}) {
  const img = (src: string, extra?: string) => (
    <Image
      src={src}
      alt={siteConfig.legalName}
      width={WIDTH}
      height={HEIGHT}
      // SVG: nothing for the optimizer to do.
      unoptimized
      loading="eager"
      className={cn("h-full w-auto", extra)}
    />
  );

  return (
    <Link
      href={href}
      aria-label={`${siteConfig.legalName} home`}
      className={cn("inline-flex h-8 shrink-0 items-center", className)}
    >
      {surface === "dark" ? (
        img(logo.compactDark)
      ) : (
        <>
          {img(logo.compactLight, "dark:hidden")}
          {img(logo.compactDark, "hidden dark:block")}
        </>
      )}
    </Link>
  );
}
