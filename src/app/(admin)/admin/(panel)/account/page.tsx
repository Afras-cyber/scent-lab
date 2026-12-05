import type { Metadata } from "next";
import { Suspense } from "react";

import { ChangePasswordForm } from "@/components/admin/account/change-password-form";
import { Section } from "@/components/admin/form-fields";
import { adminConfig } from "@/config";
import { getOwnAccount } from "@/features/account/queries";
import { formatDateTime } from "@/lib/format";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.account;

export const metadata: Metadata = { title: copy.title };

export default function AdminAccountPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold lg:text-4xl">{copy.title}</h1>
        <p className="max-w-2xl text-muted-foreground">{copy.text}</p>
      </div>
      <Suspense
        fallback={
          <div className="h-[520px] max-w-2xl animate-pulse rounded-[20px] bg-muted" />
        }
      >
        <Account />
      </Suspense>
    </div>
  );
}

async function Account() {
  const account = await getOwnAccount();
  const rows = [
    [copy.name, account.name],
    [copy.email, account.email],
    [copy.role, adminConfig.roles[account.role]],
  ] as const;
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Section title={copy.details}>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="min-w-0 text-right break-words text-heading">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </Section>
      <ChangePasswordForm
        changed={fillMessage(copy.password.changed, {
          date: formatDateTime(account.passwordChangedAt),
        })}
      />
    </div>
  );
}
