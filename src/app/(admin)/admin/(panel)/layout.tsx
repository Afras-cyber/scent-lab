import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminShell, AdminShellSkeleton } from "@/components/admin/admin-shell";
import { adminConfig, siteConfig } from "@/config";

export const metadata: Metadata = {
  title: {
    default: adminConfig.title,
    template: `%s · ${siteConfig.name} ${adminConfig.title}`,
  },
  robots: { index: false, follow: false },
};

// Every page in here is staff only. The shell runs requireAdmin(); pages,
// data functions and server actions must call it too.
export default function AdminPanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<AdminShellSkeleton />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
