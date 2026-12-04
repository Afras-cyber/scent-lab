import type { Metadata } from "next";
import { Suspense } from "react";

import { BankDetailsForm } from "@/components/admin/settings/bank-details-form";
import { DeliverySettingsForm } from "@/components/admin/settings/delivery-settings-form";
import { adminConfig } from "@/config";
import {
  getAdminSettings,
  type SettingChange,
} from "@/features/settings/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";
import { formatDateTime } from "@/lib/format";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.settings;

export const metadata: Metadata = { title: copy.title };

function changeText(change: SettingChange) {
  if (!change) return copy.neverChanged;
  const date = formatDateTime(change.at);
  return change.by
    ? fillMessage(copy.changed, { date, name: change.by })
    : fillMessage(copy.changedNoName, { date });
}

export default function AdminSettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold lg:text-4xl">{copy.title}</h1>
        <p className="max-w-2xl text-muted-foreground">{copy.text}</p>
      </div>
      <Suspense
        fallback={
          <div className="h-[600px] animate-pulse rounded-[20px] bg-muted" />
        }
      >
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  await requireAdmin("settings");
  const settings = await getAdminSettings();
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <DeliverySettingsForm
        defaultValues={settings.delivery}
        change={changeText(settings.deliveryChange)}
      />
      <BankDetailsForm
        defaultValues={settings.bank}
        change={changeText(settings.bankChange)}
      />
    </div>
  );
}
