import type { Metadata } from "next";
import { Suspense } from "react";

import { DeliveryForm } from "@/components/admin/delivery/delivery-form";
import { changeText } from "@/components/admin/settings/change-text";
import { adminConfig } from "@/config";
import { getAdminDeliverySettings } from "@/features/settings/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";

const copy = adminConfig.delivery;

export const metadata: Metadata = { title: copy.title };

export default function AdminDeliveryPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold lg:text-4xl">{copy.title}</h1>
        <p className="max-w-2xl text-muted-foreground">{copy.text}</p>
      </div>
      <Suspense
        fallback={
          <div className="h-[700px] animate-pulse rounded-[20px] bg-muted" />
        }
      >
        <Delivery />
      </Suspense>
    </div>
  );
}

async function Delivery() {
  await requireAdmin("settings");
  const delivery = await getAdminDeliverySettings();
  return (
    <DeliveryForm
      defaultValues={delivery.values}
      change={changeText(delivery.change)}
    />
  );
}
