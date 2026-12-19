import type { Metadata } from "next";

import { adminConfig, siteConfig } from "@/config";
import { poppins } from "@/lib/admin-fonts";
import { cn } from "@/lib/utils";

// "Add to Home Screen" from any admin page installs the panel as its own
// app, which iPhones need for new-order push alerts.
export const metadata: Metadata = {
  manifest: "/admin/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: `${siteConfig.name} ${adminConfig.title}`,
    statusBarStyle: "black-translucent",
  },
};

// The panel and its login page: Poppins headings (`.admin-root` in
// globals.css). The storefront never loads the font.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className={cn(poppins.variable, "admin-root flex flex-1 flex-col")}>
      {children}
    </div>
  );
}
