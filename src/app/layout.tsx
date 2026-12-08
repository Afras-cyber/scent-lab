import type { Metadata, Viewport } from "next";

import { seoConfig, siteConfig } from "@/config";
import { offerClosedInitScript } from "@/features/offers/dismiss";
import { inter, playfair } from "@/lib/fonts";
import { themeInitScript } from "@/lib/theme";
import { AppProviders } from "@/providers/app-providers";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: seoConfig.defaultTitle, template: seoConfig.titleTemplate },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    locale: siteConfig.locale.replace("-", "_"),
    url: "/",
    // The image comes from app/opengraph-image.tsx.
  },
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
