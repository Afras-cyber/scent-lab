"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { Field, Section } from "@/components/admin/form-fields";
import { inputClass, labelClass } from "@/components/admin/form-styles";
import { SaveBar } from "@/components/admin/save-bar";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { saveWhatsappReview } from "@/features/reviews/admin-actions";
import {
  SHOP_REVIEW,
  whatsappReviewFormSchema,
  type WhatsappReviewError,
  type WhatsappReviewFormValues,
} from "@/features/reviews/schemas";
import { IMAGE_TYPES, isUploadableImage } from "@/lib/image-types";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.reviews;
const form = copy.form;

const failed = { ok: false, error: "SERVER_ERROR" } as const;

/** A picked file as a preview URL, revoked when it changes. */
function usePreview(file: File | null) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);
  return url;
}

/**
 * A review received on WhatsApp: perfume (or the shop), who, stars, the
 * text, when it arrived, and optional proof (order, chat screenshot). It is
 * published on save.
 */
export function WhatsappReviewForm({
  reviewId,
  defaultValues,
  products,
  image = null,
}: {
  reviewId?: string;
  defaultValues: WhatsappReviewFormValues;
  products: { id: string; name: string; isActive: boolean }[];
  image?: string | null;
}) {
  const id = useId();
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<WhatsappReviewError | null>(null);
  const [saved, setSaved] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const preview = usePreview(file);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<WhatsappReviewFormValues>({
    resolver: zodResolver(whatsappReviewFormSchema),
    mode: "onTouched",
    defaultValues,
  });
  const consent = useWatch({ control, name: "consent" });
  const dirty = isDirty || !!file || removeImage;
  const shownImage = preview ?? (removeImage ? null : image);

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    setSaved(false);
    if (shownImage && !values.consent) return setError("CONSENT_REQUIRED");

    const body = new FormData();
    body.set(
      "data",
      JSON.stringify({
        ...values,
        id: reviewId,
        removeImage: !file && removeImage,
      }),
    );
    if (file) body.set("screenshot", file);
    const result = await saveWhatsappReview(body).catch(() => failed);
    if (!result.ok) return setError(result.error);

    if (!reviewId) {
      router.push(`/admin/reviews/${result.id}?saved=1`);
      return;
    }
    reset(values);
    setFile(null);
    setRemoveImage(false);
    setSaved(true);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {saved && !dirty && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-2xl bg-whatsapp/15 px-4 py-3 text-sm font-medium text-whatsapp"
        >
          <CheckCircle2 className="size-4" aria-hidden />
          {form.saved}
        </p>
      )}

      <Section title={form.about} hint={form.aboutHint}>
        <Field
          id={`${id}-product`}
          label={form.product}
          error={errors.productId}
        >
          <select
            id={`${id}-product`}
            {...register("productId")}
            className={inputClass}
          >
            <option value={SHOP_REVIEW}>{form.shopOption}</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.isActive ? p.name : `${p.name} (${form.archived})`}
              </option>
            ))}
          </select>
        </Field>

        <Controller
          control={control}
          name="rating"
          render={({ field: { value, onChange } }) => (
            <fieldset className="flex flex-col gap-2">
              <legend className={cn(labelClass, "mb-2")}>{form.rating}</legend>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <label
                    key={n}
                    className="cursor-pointer rounded-full p-1 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40"
                  >
                    <input
                      type="radio"
                      name={`${id}-rating`}
                      value={n}
                      checked={value === n}
                      onChange={() => onChange(n)}
                      className="sr-only"
                    />
                    <span className="sr-only">
                      {fillMessage(copy.stars, { count: n })}
                    </span>
                    <Star
                      className={cn(
                        "size-8 text-gold",
                        n <= value ? "fill-current" : "opacity-35",
                      )}
                      aria-hidden
                    />
                  </label>
                ))}
              </div>
              {errors.rating?.message && (
                <p className="text-xs text-destructive">
                  {errors.rating.message}
                </p>
              )}
            </fieldset>
          )}
        />

        <Field
          id={`${id}-body`}
          label={form.body}
          hint={form.bodyHint}
          error={errors.body}
        >
          <textarea
            id={`${id}-body`}
            rows={5}
            maxLength={2000}
            {...register("body")}
            aria-invalid={errors.body ? true : undefined}
            className={cn(inputClass, "h-auto resize-y py-3")}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-3">
          <Field
            id={`${id}-name`}
            label={form.customerName}
            hint={form.customerNameHint}
            error={errors.customerName}
          >
            <input
              id={`${id}-name`}
              {...register("customerName")}
              aria-invalid={errors.customerName ? true : undefined}
              maxLength={80}
              className={inputClass}
            />
          </Field>
          <Field
            id={`${id}-location`}
            label={form.location}
            error={errors.location}
          >
            <input
              id={`${id}-location`}
              {...register("location")}
              maxLength={80}
              placeholder={form.locationPlaceholder}
              className={inputClass}
            />
          </Field>
          <Field
            id={`${id}-received`}
            label={form.receivedOn}
            error={errors.receivedOn}
          >
            <input
              id={`${id}-received`}
              type="date"
              {...register("receivedOn")}
              aria-invalid={errors.receivedOn ? true : undefined}
              className={inputClass}
            />
          </Field>
        </div>
      </Section>

      <Section title={form.proof} hint={form.proofHint}>
        <Field
          id={`${id}-order`}
          label={form.orderCode}
          hint={form.orderCodeHint}
          error={errors.orderCode}
          className="sm:max-w-xs"
        >
          <input
            id={`${id}-order`}
            {...register("orderCode")}
            maxLength={20}
            placeholder="AYD-10482"
            autoCapitalize="characters"
            spellCheck={false}
            className={inputClass}
          />
        </Field>

        <div className="flex flex-col gap-2">
          <span className={labelClass}>{form.screenshot}</span>
          {shownImage ? (
            <Image
              src={shownImage}
              alt=""
              width={400}
              height={800}
              unoptimized={shownImage.startsWith("blob:")}
              className="h-64 w-auto max-w-full self-start rounded-2xl border bg-muted object-contain"
            />
          ) : (
            <div className="flex h-32 w-full max-w-xs items-center justify-center rounded-2xl border border-dashed bg-muted/40 text-muted-foreground">
              <ImagePlus className="size-6" aria-hidden />
            </div>
          )}
          <p className="text-xs text-muted-foreground">{form.screenshotHint}</p>
          <input
            ref={fileInput}
            type="file"
            accept={IMAGE_TYPES.join(",")}
            aria-label={form.screenshot}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              const picked = e.target.files?.[0];
              e.target.value = "";
              if (!picked) return;
              setSaved(false);
              if (!isUploadableImage(picked)) return setError("IMAGE_INVALID");
              setError(null);
              setFile(picked);
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={() => fileInput.current?.click()}
            >
              <ImagePlus aria-hidden />
              {shownImage ? form.change : form.choose}
            </Button>
            {shownImage && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isSubmitting}
                onClick={() => {
                  setSaved(false);
                  if (file) setFile(null);
                  else setRemoveImage(true);
                }}
                className="text-destructive hover:bg-destructive/10"
              >
                <Trash2 aria-hidden />
                {form.remove}
              </Button>
            )}
          </div>
        </div>

        <label
          className={cn(
            "flex cursor-pointer items-start gap-3 rounded-2xl border p-4",
            shownImage && !consent && "border-gold bg-gold/5",
          )}
        >
          <input
            type="checkbox"
            {...register("consent", {
              onChange: () =>
                setError((e) => (e === "CONSENT_REQUIRED" ? null : e)),
            })}
            className="mt-0.5 size-5 shrink-0 accent-brand-deep"
          />
          <span className="flex flex-col">
            <span className="text-sm font-semibold text-heading">
              {form.consent}
            </span>
            <span className="text-xs text-muted-foreground">
              {form.consentHint}
            </span>
          </span>
        </label>
      </Section>

      <SaveBar>
        {error && (
          <p
            role="alert"
            className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {form.errors[error]}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">
            {dirty ? form.unsaved : ""}
          </span>
          <Button
            type="submit"
            variant="gold"
            size="lg"
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            {isSubmitting ? form.saving : reviewId ? form.save : form.create}
          </Button>
        </div>
      </SaveBar>
    </form>
  );
}
