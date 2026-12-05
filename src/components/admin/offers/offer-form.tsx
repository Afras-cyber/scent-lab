"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type ReactNode } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { OfferProductPicker } from "@/components/admin/offers/offer-product-picker";
import { SaveBar } from "@/components/admin/save-bar";
import { Chips, Field, Section, Toggle } from "@/components/admin/form-fields";
import { inputClass, labelClass } from "@/components/admin/form-styles";
import { Button } from "@/components/ui/button";
import { adminConfig, siteConfig } from "@/config";
import type { OfferFormOptions } from "@/features/offers/admin-queries";
import { saveOffer } from "@/features/offers/admin-actions";
import { offerApply } from "@/features/offers/pricing";
import {
  DISCOUNT_TYPES,
  OFFER_SCOPES,
  offerCoverage,
  offerFormSchema,
  type OfferActionError,
  type OfferFormValues,
} from "@/features/offers/schemas";
import { slugify } from "@/features/products/schemas";
import { formatLKR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.offers;
const form = copy.form;

// Shown in the discount example when the offer covers nothing priced yet.
const EXAMPLE_PRICE = 10_000;

/** Radio buttons drawn as pills. */
function RadioPills({
  legend,
  children,
}: {
  legend: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className={cn(labelClass, "mb-2")}>{legend}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function RadioPill({
  label,
  ...input
}: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="inline-flex h-10 cursor-pointer items-center rounded-full border bg-card px-4 text-sm text-heading transition-colors hover:bg-muted has-checked:border-brand-deep has-checked:bg-brand-deep has-checked:font-semibold has-checked:text-brand-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40">
      <input type="radio" className="sr-only" {...input} />
      {label}
    </label>
  );
}

/**
 * Name, discount, the products it covers and the schedule of an offer. The
 * form counts what the offer covers as staff pick, and catches a rupee
 * discount that would reach the price of a covered size before saving
 * (save_offer checks it again).
 */
export function OfferForm({
  offerId,
  defaultValues,
  options,
}: {
  offerId?: string;
  defaultValues: OfferFormValues;
  options: OfferFormOptions;
}) {
  const id = useId();
  const router = useRouter();
  const [error, setError] = useState<OfferActionError | null>(null);
  const [saved, setSaved] = useState(false);
  // New offers take their URL name from the name until it's edited.
  const [slugTouched, setSlugTouched] = useState(Boolean(offerId));

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<OfferFormValues>({
    resolver: zodResolver(offerFormSchema),
    mode: "onTouched",
    defaultValues,
  });
  const [slug, discountType, discountValue, scope, collectionIds, productIds] =
    useWatch({
      control,
      name: [
        "slug",
        "discountType",
        "discountValue",
        "scope",
        "collectionIds",
        "productIds",
      ],
    });

  const coverage = offerCoverage(
    { scope, collectionIds, productIds },
    options.products,
  );
  const validValue = Number.isInteger(discountValue) && discountValue > 0;
  const tooLarge =
    discountType === "fixed" &&
    validValue &&
    coverage.minPrice !== null &&
    discountValue >= coverage.minPrice;
  const examplePrice = coverage.minPrice ?? EXAMPLE_PRICE;
  const exampleAfter = validValue
    ? offerApply({ discountType, discountValue }, examplePrice)
    : null;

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
    if (tooLarge) return setError("DISCOUNT_TOO_LARGE");

    const result = await saveOffer({ ...values, id: offerId }).catch(
      () => ({ ok: false, error: "SERVER_ERROR" }) as const,
    );
    if (!result.ok) return setError(result.error);
    if (!offerId) {
      router.push(`/admin/offers/${result.id}`);
      return;
    }
    reset(values);
    setSaved(true);
  });

  const coversText =
    coverage.count === 0
      ? form.covers.none
      : fillMessage(
          coverage.count === 1 ? form.covers.one : form.covers.other,
          { count: coverage.count },
        );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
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
          <Field
            id={`${id}-title`}
            label={form.title}
            hint={form.titleHint}
            error={errors.title}
          >
            <input
              id={`${id}-title`}
              {...register("title", {
                onChange: (e) => {
                  if (!slugTouched) {
                    setValue("slug", slugify(e.target.value).slice(0, 80), {
                      shouldDirty: true,
                    });
                  }
                },
              })}
              aria-invalid={errors.title ? true : undefined}
              maxLength={80}
              className={inputClass}
            />
          </Field>
          <Field
            id={`${id}-slug`}
            label={form.slug}
            error={errors.slug}
            hint={fillMessage(form.slugHint, {
              url: `${siteConfig.url.replace(/^https?:\/\//, "")}/shop?offer=${slug || "…"}`,
            })}
          >
            <input
              id={`${id}-slug`}
              {...register("slug", { onChange: () => setSlugTouched(true) })}
              aria-invalid={errors.slug ? true : undefined}
              maxLength={80}
              autoCapitalize="none"
              spellCheck={false}
              className={inputClass}
            />
          </Field>
        </div>
      </Section>

      <Section title={form.discount} hint={form.discountHint}>
        <RadioPills legend={form.discountType}>
          {DISCOUNT_TYPES.map((t) => (
            <RadioPill
              key={t}
              label={form.discountTypes[t]}
              value={t}
              {...register("discountType")}
            />
          ))}
        </RadioPills>
        <Field
          id={`${id}-value`}
          label={
            discountType === "percent" ? form.percentValue : form.fixedValue
          }
          error={
            errors.discountValue ??
            (tooLarge
              ? {
                  type: "max",
                  message: fillMessage(form.fixedTooLarge, {
                    price: formatLKR(coverage.minPrice!),
                  }),
                }
              : undefined)
          }
          hint={
            exampleAfter !== null
              ? fillMessage(form.example, {
                  from: formatLKR(examplePrice),
                  to: formatLKR(exampleAfter),
                })
              : undefined
          }
          className="sm:max-w-60"
        >
          <input
            id={`${id}-value`}
            type="number"
            inputMode="numeric"
            min={1}
            max={discountType === "percent" ? 90 : undefined}
            step={1}
            {...register("discountValue", { valueAsNumber: true })}
            aria-invalid={errors.discountValue || tooLarge ? true : undefined}
            className={inputClass}
          />
        </Field>
      </Section>

      <Section title={form.scope} hint={form.scopeHint}>
        <RadioPills legend={form.scopeType}>
          {OFFER_SCOPES.map((s) => (
            <RadioPill
              key={s}
              label={form.scopeTypes[s]}
              value={s}
              {...register("scope")}
            />
          ))}
        </RadioPills>
        {scope === "collections" && (
          <Controller
            control={control}
            name="collectionIds"
            render={({ field, fieldState }) => (
              <div className="flex flex-col gap-2">
                <Chips
                  label={form.collections}
                  value={field.value}
                  onChange={field.onChange}
                  options={options.collections.map((c) => ({
                    value: c.id,
                    label: c.isActive
                      ? c.name
                      : `${c.name} (${form.hiddenCollection})`,
                    muted: !c.isActive,
                  }))}
                />
                {fieldState.error?.message && (
                  <p className="text-xs text-destructive">
                    {fieldState.error.message}
                  </p>
                )}
              </div>
            )}
          />
        )}
        {scope === "products" && (
          <Controller
            control={control}
            name="productIds"
            render={({ field, fieldState }) => (
              <OfferProductPicker
                products={options.products}
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
        )}
        <p
          className={cn(
            "text-sm",
            coverage.count === 0 ? "text-destructive" : "text-muted-foreground",
          )}
          aria-live="polite"
        >
          {coversText}
        </p>
      </Section>

      <Section title={form.schedule} hint={form.scheduleHint}>
        <Toggle
          label={form.isActive}
          hint={form.isActiveHint}
          {...register("isActive")}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id={`${id}-starts`}
            label={form.startsAt}
            error={errors.startsAt}
          >
            <input
              id={`${id}-starts`}
              type="datetime-local"
              {...register("startsAt")}
              aria-invalid={errors.startsAt ? true : undefined}
              className={inputClass}
            />
          </Field>
          <Field id={`${id}-ends`} label={form.endsAt} error={errors.endsAt}>
            <input
              id={`${id}-ends`}
              type="datetime-local"
              {...register("endsAt")}
              aria-invalid={errors.endsAt ? true : undefined}
              className={inputClass}
            />
          </Field>
        </div>
        <Toggle
          label={form.showInBar}
          hint={form.showInBarHint}
          {...register("showInBar")}
        />
      </Section>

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
            {isSubmitting ? form.saving : offerId ? form.save : form.create}
          </Button>
        </div>
      </SaveBar>
    </form>
  );
}
