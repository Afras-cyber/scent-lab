import { Banknote, Clock, Droplet, Truck } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";

import { Breadcrumbs } from "@/components/common/breadcrumbs";
import { fillInfo } from "@/components/info/fill";
import { InfoLink, InfoSection } from "@/components/info/info-section";
import { WhatsappCta } from "@/components/info/whatsapp-cta";
import { infoConfig, siteConfig } from "@/config";

const page = infoConfig.about;
const icons = { drop: Droplet, clock: Clock, cash: Banknote, truck: Truck };

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="container-page flex flex-col gap-6 pt-4 pb-16 lg:gap-10 lg:pt-6 lg:pb-24">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: page.title }]}
      />

      <header className="flex flex-col gap-4 rounded-[20px] bg-brand-gradient p-6 text-brand-foreground sm:p-10 lg:p-14">
        <Image
          src={siteConfig.brand.logo.fullDark}
          alt=""
          width={1366}
          height={590}
          unoptimized
          className="mb-2 h-24 w-auto self-start sm:h-28 lg:h-36"
        />
        <span className="w-fit rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-[0.12em] uppercase">
          {page.eyebrow}
        </span>
        <h1 className="max-w-2xl text-[32px] leading-tight text-brand-foreground lg:text-[52px]">
          {page.heading}
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-brand-foreground/80 lg:text-lg">
          {fillInfo(page.intro)}
        </p>
      </header>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        {page.values.map((value) => {
          const Icon = icons[value.icon];
          return (
            <li
              key={value.title}
              className="flex flex-col gap-2 rounded-[20px] bg-card p-5 shadow-sm"
            >
              <span className="inline-flex size-10 items-center justify-center rounded-full bg-gold/15 text-gold-ink">
                <Icon className="size-5" aria-hidden />
              </span>
              <p className="font-semibold text-heading">{value.title}</p>
              <p className="text-sm text-muted-foreground">{value.text}</p>
            </li>
          );
        })}
      </ul>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        {page.sections.map((section) => (
          <article
            key={section.id}
            className="rounded-[20px] bg-card p-6 shadow-sm sm:p-8 lg:p-10"
          >
            <InfoSection section={section} />
          </article>
        ))}
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-3">
        {page.links.map((link) => (
          <InfoLink key={link.href} link={link} />
        ))}
      </div>

      <WhatsappCta />
    </div>
  );
}
