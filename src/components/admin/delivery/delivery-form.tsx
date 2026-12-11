"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";

import { Chips, Field, Section, Toggle } from "@/components/admin/form-fields";
import { inputClass } from "@/components/admin/form-styles";
import { SettingsFooter } from "@/components/admin/settings/settings-footer";
import { adminConfig } from "@/config";
import {
  PRODUCT_TYPES,
  productTypeLabel,
} from "@/features/catalog/product-type";
import { saveDeliverySettings } from "@/features/settings/admin-actions";
import {
  deliverySettingsSchema,
  type DeliverySettingsValues,
  type SettingsActionError,
} from "@/features/settings/schemas";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const t = adminConfig.delivery;

/**
 * Everything about delivery in one form, saved together by
 * `save_delivery_settings`: free delivery, Flash, COD handling charges, store
 * pickup (shown only) and every district's fee, time, on/off and Flash.
 */
export function DeliveryForm({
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
  const [zones, freeEnabled, flashEnabled, handlingEnabled] = useWatch({
    control,
    name: ["zones", "freeEnabled", "flash.enabled", "codHandling.enabled"],
  });
  const on = zones.filter((z) => z.isActive).length;
  const flashDistricts = zones.filter(
    (z) => z.isActive && z.flashAvailable,
  ).length;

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
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Section title={t.free.title} hint={t.free.text}>
          <Toggle
            label={t.free.enabled}
            hint={t.free.enabledHint}
            {...register("freeEnabled")}
          />
          <Field
            id={`${id}-free`}
            label={t.free.threshold}
            hint={t.free.thresholdHint}
            error={errors.freeThreshold}
          >
            <input
              id={`${id}-free`}
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              // Kept (and saved) while off, so switching back on restores it.
              readOnly={!freeEnabled}
              {...register("freeThreshold", { valueAsNumber: true })}
              aria-invalid={errors.freeThreshold ? true : undefined}
              className={cn(inputClass, !freeEnabled && "opacity-50")}
            />
          </Field>
          <Controller
            control={control}
            name="freeTypes"
            render={({ field }) => (
              <div className={cn(!freeEnabled && "opacity-50")}>
                <Chips
                  label={t.free.types}
                  value={field.value}
                  onChange={field.onChange}
                  options={PRODUCT_TYPES.map((type) => ({
                    value: type,
                    label: productTypeLabel(type),
                  }))}
                />
                {errors.freeTypes && (
                  <p className="mt-2 text-xs text-destructive">
                    {errors.freeTypes.message}
                  </p>
                )}
              </div>
            )}
          />
        </Section>

        <Section title={t.flash.title} hint={t.flash.text}>
          <Toggle
            label={t.flash.enabled}
            hint={t.flash.enabledHint}
            {...register("flash.enabled")}
          />
          {/* Read-only while off: kept (and saved) for switching back on. */}
          <div
            className={cn("flex flex-col gap-4", !flashEnabled && "opacity-50")}
          >
            <Field
              id={`${id}-hours`}
              label={t.flash.hours}
              error={errors.flash?.hours}
            >
              <input
                id={`${id}-hours`}
                readOnly={!flashEnabled}
                {...register("flash.hours")}
                placeholder={t.flash.hoursPlaceholder}
                maxLength={60}
                aria-invalid={errors.flash?.hours ? true : undefined}
                className={inputClass}
              />
            </Field>
            <Field
              id={`${id}-area`}
              label={t.flash.pickupArea}
              hint={t.flash.pickupAreaHint}
              error={errors.flash?.pickupArea}
            >
              <input
                id={`${id}-area`}
                readOnly={!flashEnabled}
                {...register("flash.pickupArea")}
                placeholder={t.flash.pickupAreaPlaceholder}
                maxLength={80}
                aria-invalid={errors.flash?.pickupArea ? true : undefined}
                className={inputClass}
              />
            </Field>
            <p
              className={cn(
                "text-xs font-medium",
                flashDistricts === 0 ? "text-destructive" : "text-gold-ink",
              )}
            >
              {flashDistricts === 0
                ? t.flash.noDistricts
                : fillMessage(
                    flashDistricts === 1
                      ? t.flash.districtsOn.one
                      : t.flash.districtsOn.other,
                    { count: flashDistricts },
                  )}
            </p>
          </div>
        </Section>

        <Section title={t.handling.title} hint={t.handling.text}>
          <Toggle
            label={t.handling.enabled}
            hint={t.handling.enabledHint}
            {...register("codHandling.enabled")}
          />
          <Field
            id={`${id}-handling`}
            label={t.handling.fee}
            hint={t.handling.feeHint}
            error={errors.codHandling?.fee}
          >
            <input
              id={`${id}-handling`}
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              // Kept (and saved) while off, so switching back on restores it.
              readOnly={!handlingEnabled}
              {...register("codHandling.fee", { valueAsNumber: true })}
              aria-invalid={errors.codHandling?.fee ? true : undefined}
              className={cn(inputClass, !handlingEnabled && "opacity-50")}
            />
          </Field>
        </Section>

        <Section title={t.pickup.title} hint={t.pickup.text}>
          <span className="w-fit rounded-full bg-gold/15 px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-gold-ink uppercase">
            {t.pickup.badge}
          </span>
        </Section>
      </div>

      <Section title={t.zones} hint={t.zonesHint}>
        <fieldset className="flex flex-col gap-3">
          <legend className="sr-only">{t.zones}</legend>
          <p className="text-xs text-muted-foreground">
            {fillMessage(t.activeCount, { on, total: zones.length })}
          </p>
          {errors.zones?.root?.message && (
            <p className="text-xs text-destructive">
              {errors.zones.root.message}
            </p>
          )}

          <div className="overflow-hidden rounded-2xl border">
            <div className="grid grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)_5rem_6rem] gap-3 border-b bg-muted/50 px-4 py-2.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase max-md:hidden">
              <span>{t.district}</span>
              <span>{t.fee}</span>
              <span>{t.estimatedDays}</span>
              <span className="text-center">{t.flashColumn}</span>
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
                      "grid grid-cols-2 items-start gap-3 px-4 py-3 md:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)_5rem_6rem] md:items-center",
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
                    <label
                      className={cn(
                        "flex cursor-pointer items-center gap-2 text-sm max-md:col-span-2 md:justify-center",
                        !flashEnabled && "opacity-50",
                      )}
                    >
                      <input
                        type="checkbox"
                        {...register(`zones.${i}.flashAvailable`)}
                        aria-label={`${t.flashColumn}: ${field.district}`}
                        className="size-5 accent-brand-deep"
                      />
                      <span className="md:sr-only">{t.flashColumn}</span>
                    </label>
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
