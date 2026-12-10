import { siteConfig } from "@/config";
import { waLink } from "@/lib/whatsapp/link";

import { JsonLd } from "./json-ld";

/**
 * schema.org Organization and WebSite (with the search box Google can show
 * under the result), for the home page. The coming soon page passes
 * `search={false}`: search isn't open there yet.
 */
export function SiteJsonLd({ search = true }: { search?: boolean }) {
  const sameAs = Object.values(siteConfig.social).filter(Boolean);
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            // An online shop with no street address (the client's choice).
            "@type": ["Organization", "OnlineStore"],
            "@id": `${siteConfig.url}/#organization`,
            name: siteConfig.name,
            legalName: siteConfig.legalName,
            alternateName: siteConfig.legalName,
            url: siteConfig.url,
            description: siteConfig.description,
            slogan: siteConfig.tagline,
            logo: {
              "@type": "ImageObject",
              url: `${siteConfig.url}${siteConfig.brand.logo.square}`,
              width: 512,
              height: 512,
            },
            image: `${siteConfig.url}/opengraph-image`,
            areaServed: { "@type": "Country", name: "Sri Lanka" },
            sameAs: sameAs.length ? sameAs : undefined,
            contactPoint: [
              {
                "@type": "ContactPoint",
                telephone: siteConfig.contact.phoneE164,
                contactType: "customer service",
                areaServed: "LK",
                availableLanguage: "English",
              },
              {
                "@type": "ContactPoint",
                url: waLink(),
                contactType: "sales",
                areaServed: "LK",
                availableLanguage: "English",
              },
            ],
          },
          {
            "@type": "WebSite",
            "@id": `${siteConfig.url}/#website`,
            name: siteConfig.name,
            url: siteConfig.url,
            inLanguage: siteConfig.language,
            publisher: { "@id": `${siteConfig.url}/#organization` },
            potentialAction: search
              ? {
                  "@type": "SearchAction",
                  target: {
                    "@type": "EntryPoint",
                    urlTemplate: `${siteConfig.url}/search?q={search_term_string}`,
                  },
                  "query-input": "required name=search_term_string",
                }
              : undefined,
          },
        ],
      }}
    />
  );
}
