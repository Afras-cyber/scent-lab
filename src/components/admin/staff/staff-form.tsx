"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { SaveBar } from "@/components/admin/save-bar";
import { Field, Section, Toggle } from "@/components/admin/form-fields";
import { inputClass, labelClass } from "@/components/admin/form-styles";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { createStaff, updateStaff } from "@/features/staff/admin-actions";
import {
  ADMIN_ROLES,
  newStaffSchema,
  staffFormSchema,
  type NewStaffValues,
  type StaffActionError,
  type StaffFormValues,
} from "@/features/staff/schemas";
import { cn } from "@/lib/utils";

const copy = adminConfig.staff;
const form = copy.form;

const newResolver = zodResolver(newStaffSchema);
// Editing leaves the password to its own form.
const editResolver = zodResolver(
  staffFormSchema.extend({ password: z.string(), confirm: z.string() }),
);

/**
 * Name, email, role and state of an account; a new one also takes its first
 * password. Your own account can't lose its admin role or be switched off.
 */
export function StaffForm({
  staffId,
  isSelf = false,
  defaultValues,
}: {
  staffId?: string;
  isSelf?: boolean;
  defaultValues: StaffFormValues | NewStaffValues;
}) {
  const id = useId();
  const router = useRouter();
  const [error, setError] = useState<StaffActionError | null>(null);
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<NewStaffValues>({
    resolver: staffId ? editResolver : newResolver,
    mode: "onTouched",
    defaultValues: { password: "", confirm: "", ...defaultValues },
  });

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!isDirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    setSaved(false);
    if (staffId) {
      const { name, email, role, isActive } = values;
      const result = await updateStaff({
        id: staffId,
        name,
        email,
        role,
        isActive,
      }).catch(() => ({ ok: false, error: "SERVER_ERROR" }) as const);
      if (!result.ok) return setError(result.error);
      reset(values);
      setSaved(true);
    } else {
      const result = await createStaff(values).catch(
        () => ({ ok: false, error: "SERVER_ERROR" }) as const,
      );
      if (!result.ok) return setError(result.error);
      router.push(`/admin/staff/${result.id}`);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {saved && !isDirty && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-2xl bg-whatsapp/15 px-4 py-3 text-sm font-medium text-whatsapp"
        >
          <CheckCircle2 className="size-4" aria-hidden />
          {form.saved}
        </p>
      )}
      <Section title={form.details}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={`${id}-name`} label={form.name} error={errors.name}>
            <input
              id={`${id}-name`}
              {...register("name")}
              aria-invalid={errors.name ? true : undefined}
              maxLength={80}
              autoComplete="off"
              className={inputClass}
            />
          </Field>
          <Field
            id={`${id}-email`}
            label={form.email}
            hint={form.emailHint}
            error={errors.email}
          >
            <input
              id={`${id}-email`}
              type="email"
              {...register("email")}
              aria-invalid={errors.email ? true : undefined}
              maxLength={254}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className={inputClass}
            />
          </Field>
        </div>

        {isSelf ? (
          <p className="rounded-2xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
            {form.selfHint}
          </p>
        ) : (
          <>
            <fieldset className="flex flex-col gap-2">
              <legend className={cn(labelClass, "mb-2")}>{form.role}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {ADMIN_ROLES.map((role) => (
                  <label
                    key={role}
                    className="flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors hover:border-gold/60 has-checked:border-gold has-checked:bg-gold/5 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/30"
                  >
                    <input
                      type="radio"
                      value={role}
                      {...register("role")}
                      className="mt-0.5 size-4 accent-brand-deep"
                    />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold text-heading">
                        {adminConfig.roles[role]}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {form.roleHints[role]}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Toggle
              label={form.isActive}
              hint={form.isActiveHint}
              {...register("isActive")}
            />
          </>
        )}
      </Section>

      {!staffId && (
        <Section title={form.password} hint={form.passwordText}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              id={`${id}-password`}
              label={form.password}
              hint={form.passwordHint}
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
              label={form.confirm}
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
          </div>
        </Section>
      )}

      <SaveBar>
        {error && (
          <p
            role="alert"
            className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {copy.errors[error]}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">
            {isDirty ? form.unsaved : ""}
          </span>
          <Button
            type="submit"
            variant="gold"
            size="lg"
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            {isSubmitting ? form.saving : staffId ? form.save : form.create}
          </Button>
        </div>
      </SaveBar>
    </form>
  );
}
