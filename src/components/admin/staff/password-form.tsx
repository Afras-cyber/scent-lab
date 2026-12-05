"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";

import { Field, Section } from "@/components/admin/form-fields";
import { inputClass } from "@/components/admin/form-styles";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { setStaffPassword } from "@/features/staff/admin-actions";
import {
  passwordFormSchema,
  type PasswordFormValues,
  type StaffActionError,
} from "@/features/staff/schemas";

const copy = adminConfig.staff;
const t = copy.password;

/**
 * Sets someone else's new password. Your own is changed on My account, with
 * the current one; the staff page links there instead.
 */
export function PasswordForm({
  staffId,
  changed,
}: {
  staffId: string;
  changed: string;
}) {
  const id = useId();
  const router = useRouter();
  const [error, setError] = useState<StaffActionError | null>(null);
  const [saved, setSaved] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordFormSchema),
    mode: "onTouched",
    defaultValues: { password: "", confirm: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    setSaved(false);
    const result = await setStaffPassword(staffId, values).catch(
      () => ({ ok: false, error: "SERVER_ERROR" }) as const,
    );
    if (!result.ok) return setError(result.error);
    // Your own sessions just ended: re-rendering sends you to sign in.
    if (result.signedOut) return router.refresh();
    reset();
    setSaved(true);
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <Section title={t.title} hint={t.text}>
        {saved && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-2xl bg-whatsapp/15 px-4 py-3 text-sm font-medium text-whatsapp"
          >
            <CheckCircle2 className="size-4 shrink-0" aria-hidden />
            {t.saved}
          </p>
        )}
        <Field
          id={`${id}-password`}
          label={copy.form.password}
          hint={copy.form.passwordHint}
          error={errors.password}
        >
          <input
            id={`${id}-password`}
            type="password"
            {...register("password")}
            aria-invalid={errors.password ? true : undefined}
            autoComplete="new-password"
            className={inputClass}
          />
        </Field>
        <Field
          id={`${id}-confirm`}
          label={copy.form.confirm}
          error={errors.confirm}
        >
          <input
            id={`${id}-confirm`}
            type="password"
            {...register("confirm")}
            aria-invalid={errors.confirm ? true : undefined}
            autoComplete="new-password"
            className={inputClass}
          />
        </Field>
        {error && (
          <p
            role="alert"
            className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {copy.errors[error]}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">{changed}</span>
          <Button type="submit" variant="outline" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            {isSubmitting ? copy.form.saving : t.save}
          </Button>
        </div>
      </Section>
    </form>
  );
}
