import { Breadcrumbs } from "@/components/common/breadcrumbs";

import { fillInfo } from "./fill";

/** Breadcrumbs, pill label, serif heading and intro of a help page. */
export function InfoHeader({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: string;
  intro: string;
}) {
  return (
    <>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: title }]} />
      <header className="flex max-w-3xl flex-col gap-3">
        <span className="w-fit rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-secondary-foreground uppercase">
          {eyebrow}
        </span>
        <h1 className="text-3xl font-semibold md:text-4xl lg:text-[44px] lg:leading-tight">
          {title}
        </h1>
        <p className="text-base leading-relaxed text-foreground lg:text-lg">
          {fillInfo(intro)}
        </p>
      </header>
    </>
  );
}
