import { Breadcrumbs } from "@/components/common/breadcrumbs";
import { legalConfig, siteConfig } from "@/config";
import type { LegalConfig } from "@/config/schema";
import { formatDate } from "@/lib/format";
import { fillMessage } from "@/lib/whatsapp/link";

const tokens = {
  business: siteConfig.documents.businessName,
  site: siteConfig.domain,
  whatsapp: siteConfig.contact.whatsapp.display,
};

/**
 * A text page from `legal.config.ts`: heading, last-updated date and intro,
 * then the sections in a white card, with a sticky contents list on desktop.
 */
export function LegalPage({ page }: { page: LegalConfig["terms"] }) {
  const fill = (text: string) => fillMessage(text, tokens);

  return (
    <div className="container-page flex flex-col gap-6 pt-4 pb-16 lg:gap-10 lg:pt-6 lg:pb-24">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: page.title }]}
      />
      <header className="flex max-w-3xl flex-col gap-3">
        <span className="w-fit rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-secondary-foreground uppercase">
          {legalConfig.eyebrow}
        </span>
        <h1 className="text-3xl font-semibold md:text-4xl lg:text-[44px] lg:leading-tight">
          {page.title}
        </h1>
        <p className="text-sm text-muted-foreground">
          {legalConfig.updatedLabel}{" "}
          <time dateTime={legalConfig.updated}>
            {formatDate(`${legalConfig.updated}T12:00:00+05:30`)}
          </time>
        </p>
        <p className="text-base leading-relaxed text-foreground lg:text-lg">
          {fill(page.intro)}
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
        <nav
          aria-label={legalConfig.contents}
          className="rounded-[20px] bg-card p-5 shadow-sm lg:sticky lg:top-28"
        >
          <p className="mb-3 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            {legalConfig.contents}
          </p>
          <ol className="flex flex-col gap-2 text-sm">
            {page.sections.map((section, i) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="flex gap-2 text-heading underline-offset-2 hover:text-gold-ink hover:underline"
                >
                  <span className="text-gold-ink tabular-nums">{i + 1}.</span>
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="flex max-w-3xl flex-col gap-8 rounded-[20px] bg-card p-6 shadow-sm sm:p-8 lg:p-10">
          {page.sections.map((section, i) => (
            <section
              key={section.id}
              id={section.id}
              className="flex scroll-mt-28 flex-col gap-3"
            >
              <h2 className="flex items-baseline gap-3 font-serif text-xl text-heading sm:text-2xl">
                <span className="font-sans text-sm font-semibold text-gold-ink tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {section.title}
              </h2>
              {section.paragraphs.map((text) => (
                <p key={text} className="leading-relaxed text-foreground">
                  {fill(text)}
                </p>
              ))}
              {section.list && (
                <ul className="flex list-disc flex-col gap-1.5 pl-5 leading-relaxed text-foreground marker:text-gold">
                  {section.list.map((text) => (
                    <li key={text}>{fill(text)}</li>
                  ))}
                </ul>
              )}
              {"note" in section && section.note && (
                <p className="leading-relaxed text-foreground">
                  {fill(section.note)}
                </p>
              )}
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}
