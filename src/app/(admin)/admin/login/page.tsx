import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginForm } from "@/components/admin/login-form";
import { Logo } from "@/components/layout/logo";
import { adminConfig } from "@/config";

const copy = adminConfig.login;

export const metadata: Metadata = {
  title: `${copy.title} · ${adminConfig.title}`,
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center bg-brand-gradient px-4 py-12">
      <div className="flex w-full max-w-sm flex-col items-center gap-6">
        <Logo className="text-brand-foreground" />
        <div className="flex w-full flex-col gap-5 rounded-[20px] bg-card p-6 sm:p-8">
          <div className="flex flex-col items-start gap-3">
            <span className="rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-secondary-foreground uppercase">
              {copy.eyebrow}
            </span>
            <h1 className="text-3xl font-semibold">{copy.title}</h1>
          </div>
          {/* Reads ?next= from the URL, so it renders in the browser. */}
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
