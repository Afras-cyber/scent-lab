import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { Section } from "@/components/admin/form-fields";
import { PasswordForm } from "@/components/admin/staff/password-form";
import { StaffForm } from "@/components/admin/staff/staff-form";
import { UnlockButton } from "@/components/admin/staff/unlock-button";
import { adminConfig } from "@/config";
import {
  getStaffMember,
  type AdminStaffMember,
} from "@/features/staff/admin-queries";
import { requireAdmin } from "@/lib/auth/guards";
import { formatDateTime } from "@/lib/format";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.staff;

export const metadata: Metadata = { title: copy.title };

export default function EditStaffPage({
  params,
}: PageProps<"/admin/staff/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-6">
          <div className="h-10 w-72 animate-pulse rounded-full bg-muted" />
          <div className="h-96 animate-pulse rounded-[20px] bg-muted" />
        </div>
      }
    >
      <EditStaff params={params} />
    </Suspense>
  );
}

async function EditStaff({
  params,
}: {
  params: PageProps<"/admin/staff/[id]">["params"];
}) {
  const admin = await requireAdmin("staff");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const member = await getStaffMember(id.data);
  if (!member) notFound();
  const isSelf = member.id === admin.id;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link
          href="/admin/staff"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-heading"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {copy.form.back}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold lg:text-4xl">{member.name}</h1>
          {isSelf && (
            <span className="rounded-full bg-gold/15 px-2.5 py-1 text-xs font-semibold text-gold">
              {copy.you}
            </span>
          )}
          {!member.isActive && (
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
              {copy.inactive}
            </span>
          )}
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <StaffForm
          staffId={member.id}
          isSelf={isSelf}
          defaultValues={member.values}
        />
        <div className="flex flex-col gap-6">
          <SignInDetails member={member} />
          {isSelf ? (
            <Section title={copy.password.title} hint={copy.password.selfText}>
              <Link
                href="/admin/account"
                className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-heading hover:underline"
              >
                {copy.password.selfLink}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Section>
          ) : (
            <PasswordForm
              staffId={member.id}
              changed={fillMessage(copy.password.changed, {
                date: formatDateTime(member.passwordChangedAt),
              })}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function SignInDetails({ member }: { member: AdminStaffMember }) {
  const t = copy.signIn;
  return (
    <Section title={t.title}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-muted-foreground">{t.lastLogin}</dt>
        <dd className="text-right text-heading">
          {member.lastLoginAt ? formatDateTime(member.lastLoginAt) : t.never}
        </dd>
        <dt className="text-muted-foreground">{t.created}</dt>
        <dd className="text-right text-heading">
          {formatDateTime(member.createdAt)}
        </dd>
      </dl>
      {member.lockedUntil && (
        <div className="flex flex-col gap-3 rounded-2xl bg-destructive/10 p-4">
          <p className="text-sm text-destructive">
            {fillMessage(t.lockedText, {
              date: formatDateTime(member.lockedUntil),
            })}
          </p>
          <UnlockButton staffId={member.id} />
        </div>
      )}
    </Section>
  );
}
