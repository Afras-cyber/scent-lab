import type { Metadata, Viewport } from "next";

import { seoConfig, siteConfig } from "@/config";
import { offerClosedInitScript } from "@/features/offers/dismiss";
import { inter, playfair } from "@/lib/fonts";
import { openGraph } from "@/lib/seo";
import { themeInitScript } from "@/lib/theme";
import { AppProviders } from "@/providers/app-providers";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: seoConfig.defaultTitle, template: seoConfig.titleTemplate },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  // No `url` here: children would inherit it, and a page's og:url must be
  // its own address.
  openGraph: openGraph({}),
  twitter: {
    card: "summary_large_image",
    site: seoConfig.twitterHandle || undefined,
  },
  verification: seoConfig.googleSiteVerification
    ? { google: seoConfig.googleSiteVerification }
    : undefined,
};

export const viewport: Viewport = {
  themeColor: siteConfig.brand.themeColor,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={siteConfig.language}
      className={`${inter.variable} ${playfair.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: offerClosedInitScript }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
