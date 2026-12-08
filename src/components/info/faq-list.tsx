import { ChevronDown } from "lucide-react";

import { infoConfig, type InfoConfig } from "@/config";

import { fillInfo } from "./fill";
import { InfoLink } from "./info-section";

const { topics } = infoConfig.faq;
// Widened from the literal config so optional fields (`link`) can be read.
const groups: InfoConfig["faq"]["groups"] = infoConfig.faq.groups;

/**
 * Questions grouped by topic, each a native <details> (keyboard and screen
 * reader friendly, no JavaScript), with a topic list to jump between groups.
 */
export function FaqList() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
      <nav
        aria-label={topics}
        className="rounded-[20px] bg-card p-5 shadow-sm lg:sticky lg:top-28"
      >
        <ul className="flex flex-wrap gap-2 text-sm lg:flex-col lg:gap-2.5">
          {groups.map((group) => (
            <li key={group.id}>
              <a
                href={`#${group.id}`}
                className="inline-flex rounded-full bg-secondary px-3 py-1.5 text-secondary-foreground hover:bg-secondary/70 lg:bg-transparent lg:p-0 lg:text-heading lg:underline-offset-2 lg:hover:bg-transparent lg:hover:text-gold-ink lg:hover:underline"
              >
                {group.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex max-w-3xl flex-col gap-8">
        {groups.map((group) => (
          <section
            key={group.id}
            id={group.id}
            aria-labelledby={`${group.id}-title`}
            className="flex scroll-mt-28 flex-col gap-3"
          >
            <h2
              id={`${group.id}-title`}
              className="font-serif text-xl text-heading sm:text-2xl"
            >
              {group.title}
            </h2>
            <div className="divide-y rounded-[20px] bg-card px-5 shadow-sm sm:px-6">
              {group.items.map((item) => (
                <details key={item.q} className="group py-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium text-heading [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <ChevronDown
                      className="size-5 shrink-0 text-gold-ink transition-transform group-open:rotate-180"
                      aria-hidden
                    />
                  </summary>
                  <div className="flex flex-col gap-3 pb-5 leading-relaxed text-foreground">
                    <p>{fillInfo(item.a)}</p>
                    {item.link && <InfoLink link={item.link} />}
                  </div>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

/** schema.org FAQPage data for the same questions. */
export function faqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: groups.flatMap((group) =>
      group.items.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: fillInfo(item.a) },
      })),
    ),
  };
}
