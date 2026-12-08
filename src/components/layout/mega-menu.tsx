"use client";

import { ArrowRight, ChevronDown, Menu } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { NavigationMenu } from "radix-ui";

import type { ResolvedNavigation } from "@/features/navigation/resolve";
import { cn } from "@/lib/utils";

type Props = ResolvedNavigation;

// Desktop nav row: "Shop All" opens the full-width mega menu; the other links
// go straight to their page. Radix handles hover intent, Esc and arrow keys.
// Both come from /admin/menus (`getNavigation`).
export function MegaMenu({ mainNav, megaMenu }: Props) {
  return (
    <NavigationMenu.Root className="relative" delayDuration={100}>
      <div className="container-page flex h-14 items-center gap-4">
        <NavigationMenu.List className="flex items-center gap-1 xl:gap-2">
          {megaMenu.groups.length > 0 && (
            <NavigationMenu.Item>
              <NavigationMenu.Trigger className="group inline-flex h-9 items-center gap-2 rounded-full bg-gold pr-3 pl-4 text-[13px] font-semibold text-brand-deep transition-colors hover:bg-gold/90 xl:text-sm">
                <Menu className="size-4" aria-hidden />
                Shop All
                <ChevronDown
                  className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180"
                  aria-hidden
                />
              </NavigationMenu.Trigger>
              <NavigationMenu.Content className="data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in">
                <MegaMenuPanel {...megaMenu} />
              </NavigationMenu.Content>
            </NavigationMenu.Item>
          )}

          {mainNav.map((item, i) => (
            <NavigationMenu.Item key={`${i}-${item.href}`}>
              <NavigationMenu.Link asChild>
                <Link
                  href={item.href}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-full px-3 text-[13px] text-brand-foreground/90 transition-colors hover:bg-white/10 hover:text-brand-foreground xl:text-sm",
                    item.badge && "font-semibold text-brand-foreground",
                  )}
                >
                  {item.label}
                  {item.badge && (
                    <span className="rounded-full bg-gold px-2 py-0.5 text-[9px] font-bold tracking-wide text-brand-deep uppercase xl:text-[10px]">
                      {item.badge}
                    </span>
                  )}
                </Link>
              </NavigationMenu.Link>
            </NavigationMenu.Item>
          ))}
        </NavigationMenu.List>
      </div>

      <div className="absolute inset-x-0 top-full">
        <NavigationMenu.Viewport className="h-(--radix-navigation-menu-viewport-height) overflow-hidden bg-popover text-popover-foreground shadow-[0_16px_32px_-16px_rgb(8_27_26/0.25)] transition-[height] duration-200 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
      </div>
    </NavigationMenu.Root>
  );
}

function MegaMenuPanel({ groups, featured }: Props["megaMenu"]) {
  return (
    <div
      className="container-page grid gap-8 py-10"
      // One column per group (1–4), then the featured card.
      style={{
        gridTemplateColumns: `repeat(${Math.max(groups.length, 3)}, minmax(0, 1fr))${featured ? " minmax(0, 340px)" : ""}`,
      }}
    >
      {groups.map((group, i) => (
        <div key={`${i}-${group.title}`} className="flex flex-col gap-4">
          <p className="text-[13px] font-semibold tracking-[0.12em] text-heading uppercase xl:text-sm">
            {group.title}
          </p>
          <ul className="flex flex-col gap-2.5">
            {group.links.map((link, j) => (
              <li key={`${j}-${link.href}`}>
                <NavigationMenu.Link asChild>
                  <Link
                    href={link.href}
                    className="text-[13px] text-foreground transition-colors hover:text-gold xl:text-sm"
                  >
                    {link.label}
                  </Link>
                </NavigationMenu.Link>
              </li>
            ))}
            {group.viewAll && (
              <li>
                <NavigationMenu.Link asChild>
                  <Link
                    href={group.viewAll}
                    className="inline-flex items-center gap-2 text-[13px] font-semibold text-heading hover:text-gold xl:text-sm"
                  >
                    View all <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </NavigationMenu.Link>
              </li>
            )}
          </ul>
        </div>
      ))}

      {featured && (
        <div className="relative col-start-[-2] flex flex-col items-start gap-2 self-start overflow-hidden rounded-[20px] bg-brand-gradient p-7 text-brand-foreground">
          <p className="text-[11px] font-semibold tracking-[0.12em] text-brand-foreground/80 uppercase xl:text-xs">
            {featured.eyebrow}
          </p>
          <p className="font-serif text-xl xl:text-2xl">{featured.title}</p>
          <p className="text-[13px] text-brand-foreground/80 xl:text-sm">
            {featured.text}
          </p>
          <NavigationMenu.Link asChild>
            <Link
              href={featured.cta.href}
              className="mt-3 inline-flex h-10 items-center rounded-full bg-white px-5 text-[13px] font-semibold text-brand-deep transition-colors hover:bg-white/90 xl:text-sm"
            >
              {featured.cta.label}
            </Link>
          </NavigationMenu.Link>
          <Image
            src="/images/collections/Bottle.png"
            alt=""
            width={70}
            height={98}
            className="absolute top-7 right-7 h-auto w-16"
          />
        </div>
      )}
    </div>
  );
}
