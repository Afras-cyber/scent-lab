import type { Metadata } from "next";
import { Suspense } from "react";

import { BankDetailsForm } from "@/components/admin/settings/bank-details-form";
import { changeText } from "@/components/admin/settings/change-text";
import { adminConfig } from "@/config";
import { getAdminBankDetails } from "@/features/settings/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.settings;

export const metadata: Metadata = { title: copy.title };

export default function AdminSettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold lg:text-4xl">{copy.title}</h1>
        <p className="max-w-2xl text-muted-foreground">{copy.text}</p>
      </div>
      <Suspense
        fallback={
          <div className="h-[420px] max-w-2xl animate-pulse rounded-[20px] bg-muted" />
        }
      >
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  await requireAdmin("settings");
  const bank = await getAdminBankDetails();
  return (
    <div className="max-w-2xl">
      <BankDetailsForm
        defaultValues={bank.values}
        change={changeText(bank.change)}
      />
    </div>
  );
}
