"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";

import { Field, Section } from "@/components/admin/form-fields";
import { inputClass } from "@/components/admin/form-styles";
import { adminConfig, commerceConfig } from "@/config";
import { saveBankDetails } from "@/features/settings/admin-actions";
import {
  bankDetailsSchema,
  type BankDetailsValues,
  type SettingsActionError,
} from "@/features/settings/schemas";

import { SettingsFooter } from "./settings-footer";

const copy = adminConfig.settings;
const t = copy.bank;
const FIELDS = ["bankName", "accountName", "accountNumber", "branch"] as const;

/** Bank transfer details; empty fields use the config values. */
export function BankDetailsForm({
  defaultValues,
  change,
}: {
  defaultValues: BankDetailsValues;
  change: string;
}) {
  const id = useId();
  const [error, setError] = useState<SettingsActionError | null>(null);
  const [saved, setSaved] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<BankDetailsValues>({
    resolver: zodResolver(bankDetailsSchema),
    mode: "onTouched",
    defaultValues,
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    setSaved(false);
    const result = await saveBankDetails(values).catch(
      () => ({ ok: false, error: "SERVER_ERROR" }) as const,
    );
    if (!result.ok) return setError(result.error);
    reset(values);
    setSaved(true);
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <Section title={t.title} hint={t.text}>
        <div className="grid gap-5 sm:grid-cols-2">
          {FIELDS.map((name) => (
            <Field
              key={name}
              id={`${id}-${name}`}
              label={t[name]}
              error={errors[name]}
            >
              <input
                id={`${id}-${name}`}
                {...register(name)}
                placeholder={commerceConfig.bankTransfer[name]}
                maxLength={80}
                inputMode={name === "accountNumber" ? "numeric" : undefined}
                aria-invalid={errors[name] ? true : undefined}
                className={inputClass}
              />
            </Field>
          ))}
        </div>
        <SettingsFooter
          error={error}
          saved={saved}
          dirty={isDirty}
          submitting={isSubmitting}
          change={change}
          label={t.save}
        />
      </Section>
    </form>
  );
}
