import { ArrowRight } from "lucide-react";
import Link from "next/link";

import type { InfoConfig } from "@/config";

import { fillInfo } from "./fill";

type Section = InfoConfig["delivery"]["sections"][number];

/** A titled block of paragraphs with an optional link, inside a page card. */
export function InfoSection({ section }: { section: Section }) {
  return (
    <section
      id={section.id}
      className="flex scroll-mt-28 flex-col gap-3"
      aria-labelledby={`${section.id}-title`}
    >
      <h2
        id={`${section.id}-title`}
        className="font-serif text-xl text-heading sm:text-2xl"
      >
        {section.title}
      </h2>
      {section.paragraphs.map((text) => (
        <p key={text} className="leading-relaxed text-foreground">
          {fillInfo(text)}
        </p>
      ))}
      {section.link && <InfoLink link={section.link} />}
    </section>
  );
}

/** "Track your order →" style link to another page of the site. */
export function InfoLink({ link }: { link: { label: string; href: string } }) {
  return (
    <Link
      href={link.href}
      className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-gold-ink underline-offset-4 hover:underline"
    >
      {link.label}
      <ArrowRight className="size-4" aria-hidden />
    </Link>
  );
}
