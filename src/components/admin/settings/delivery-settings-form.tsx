"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";

import { Field, Section } from "@/components/admin/form-fields";
import { inputClass } from "@/components/admin/form-styles";
import { adminConfig } from "@/config";
import { saveDeliverySettings } from "@/features/settings/admin-actions";
import {
  deliverySettingsSchema,
  type DeliverySettingsValues,
  type SettingsActionError,
} from "@/features/settings/schemas";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

import { SettingsFooter } from "./settings-footer";

const copy = adminConfig.settings;
const t = copy.delivery;

/** Free-delivery amount and every district's fee, time and on/off. */
export function DeliverySettingsForm({
  defaultValues,
  change,
}: {
  defaultValues: DeliverySettingsValues;
  change: string;
}) {
  const id = useId();
  const [error, setError] = useState<SettingsActionError | null>(null);
  const [saved, setSaved] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<DeliverySettingsValues>({
    resolver: zodResolver(deliverySettingsSchema),
    mode: "onTouched",
    defaultValues,
  });
  const { fields } = useFieldArray({ control, name: "zones" });
  const zones = useWatch({ control, name: "zones" });
  const on = zones.filter((z) => z.isActive).length;

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    setSaved(false);
    const result = await saveDeliverySettings(values).catch(
      () => ({ ok: false, error: "SERVER_ERROR" }) as const,
    );
    if (!result.ok) return setError(result.error);
    reset(values);
    setSaved(true);
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <Section title={t.title} hint={t.text}>
        <Field
          id={`${id}-free`}
          label={t.freeThreshold}
          hint={t.freeThresholdHint}
          error={errors.freeThreshold}
          className="max-w-xs"
        >
          <input
            id={`${id}-free`}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            {...register("freeThreshold", { valueAsNumber: true })}
            aria-invalid={errors.freeThreshold ? true : undefined}
            className={inputClass}
          />
        </Field>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 flex w-full flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-heading">
              {t.zones}
            </span>
            <span className="text-xs text-muted-foreground">
              {fillMessage(t.activeCount, { on, total: zones.length })}
            </span>
          </legend>
          <p className="text-xs text-muted-foreground">{t.zonesHint}</p>
          {errors.zones?.root?.message && (
            <p className="text-xs text-destructive">
              {errors.zones.root.message}
            </p>
          )}

          <div className="overflow-hidden rounded-2xl border">
            <div className="grid grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)_6rem] gap-3 border-b bg-muted/50 px-4 py-2.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase max-md:hidden">
              <span>{t.district}</span>
              <span>{t.fee}</span>
              <span>{t.estimatedDays}</span>
              <span className="text-right">{t.isActive}</span>
            </div>
            <ul className="divide-y">
              {fields.map((field, i) => {
                const zoneErrors = errors.zones?.[i];
                const active = zones[i]?.isActive;
                return (
                  <li
                    key={field.id}
                    className={cn(
                      "grid grid-cols-2 items-start gap-3 px-4 py-3 md:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)_6rem] md:items-center",
                      !active && "bg-muted/40",
                    )}
                  >
                    <span
                      className={cn(
                        "font-medium text-heading max-md:self-center",
                        !active && "text-muted-foreground",
                      )}
                    >
                      {field.district}
                    </span>
                    <label className="flex cursor-pointer items-center justify-end gap-2 text-sm md:order-last">
                      <span className="md:sr-only">{t.isActive}</span>
                      <input
                        type="checkbox"
                        {...register(`zones.${i}.isActive`)}
                        aria-label={`${t.isActive}: ${field.district}`}
                        className="size-5 accent-brand-deep"
                      />
                    </label>
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor={`${id}-fee-${i}`}
                        className="text-xs text-muted-foreground md:sr-only"
                      >
                        {t.fee}
                      </label>
                      <input
                        id={`${id}-fee-${i}`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        {...register(`zones.${i}.fee`, { valueAsNumber: true })}
                        aria-invalid={zoneErrors?.fee ? true : undefined}
                        className={cn(inputClass, "h-10")}
                      />
                      {zoneErrors?.fee?.message && (
                        <p className="text-xs text-destructive">
                          {zoneErrors.fee.message}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor={`${id}-days-${i}`}
                        className="text-xs text-muted-foreground md:sr-only"
                      >
                        {t.estimatedDays}
                      </label>
                      <input
                        id={`${id}-days-${i}`}
                        {...register(`zones.${i}.estimatedDays`)}
                        placeholder={t.estimatedDaysPlaceholder}
                        maxLength={40}
                        aria-invalid={
                          zoneErrors?.estimatedDays ? true : undefined
                        }
                        className={cn(inputClass, "h-10")}
                      />
                      {zoneErrors?.estimatedDays?.message && (
                        <p className="text-xs text-destructive">
                          {zoneErrors.estimatedDays.message}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </fieldset>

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
