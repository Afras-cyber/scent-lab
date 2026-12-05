import { siteConfig } from "@/config";

import { JsonLd } from "./json-ld";

/**
 * schema.org Organization and WebSite (with the search box Google can show
 * under the result), for the home page.
 */
export function SiteJsonLd() {
  const sameAs = Object.values(siteConfig.social).filter(Boolean);
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": `${siteConfig.url}/#organization`,
            name: siteConfig.name,
            legalName: siteConfig.legalName,
            url: siteConfig.url,
            description: siteConfig.description,
            sameAs: sameAs.length ? sameAs : undefined,
            contactPoint: {
              "@type": "ContactPoint",
              telephone: siteConfig.contact.phoneE164,
              contactType: "customer service",
              areaServed: "LK",
              availableLanguage: "English",
            },
          },
          {
            "@type": "WebSite",
            "@id": `${siteConfig.url}/#website`,
            name: siteConfig.name,
            url: siteConfig.url,
            inLanguage: siteConfig.language,
            publisher: { "@id": `${siteConfig.url}/#organization` },
            potentialAction: {
              "@type": "SearchAction",
              target: {
                "@type": "EntryPoint",
                urlTemplate: `${siteConfig.url}/search?q={search_term_string}`,
              },
              "query-input": "required name=search_term_string",
            },
          },
        ],
      }}
    />
  );
}
