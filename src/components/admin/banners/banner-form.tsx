"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, ImagePlus, Loader2, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { useForm } from "react-hook-form";

import { Field, Section, Toggle } from "@/components/admin/form-fields";
import { inputClass, labelClass } from "@/components/admin/form-styles";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import {
  removeBannerMobileImage,
  saveBanner,
  uploadBannerMobileImage,
} from "@/features/banners/admin-actions";
import {
  bannerFormSchema,
  type BannerActionError,
  type BannerFormValues,
} from "@/features/banners/schemas";
import { IMAGE_TYPES, isUploadableImage } from "@/lib/image-types";
import { cn } from "@/lib/utils";

const copy = adminConfig.banners;
const form = copy.form;

const failed = { ok: false, error: "SERVER_ERROR" } as const;

/** A picked file as a preview URL, revoked when it changes. */
function usePreview(file: File | null) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);
  return url;
}

function ArtworkPicker({
  label,
  hint,
  aspect,
  src,
  onPick,
  onRemove,
  removeLabel,
  disabled,
}: {
  label: string;
  hint: string;
  aspect: string;
  src: string | null;
  onPick: (file: File) => void;
  onRemove?: () => void;
  removeLabel?: string;
  disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col gap-2">
      <span className={labelClass}>{label}</span>
      {src ? (
        <Image
          src={src}
          alt=""
          width={1440}
          height={548}
          unoptimized={src.startsWith("blob:")}
          className={cn("w-full rounded-2xl bg-muted object-cover", aspect)}
        />
      ) : (
        <div
          className={cn(
            "flex w-full items-center justify-center rounded-2xl border border-dashed bg-muted/40 text-muted-foreground",
            aspect,
          )}
        >
          <ImagePlus className="size-6" aria-hidden />
        </div>
      )}
      <p className="text-xs text-muted-foreground">{hint}</p>
      <input
        ref={input}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        aria-label={label}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file);
          e.target.value = "";
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => input.current?.click()}
        >
          <ImagePlus aria-hidden />
          {src ? form.change : form.choose}
        </Button>
        {onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={onRemove}
            className="text-destructive hover:bg-destructive/10"
          >
            <Trash2 aria-hidden />
            {removeLabel}
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * Artwork, details and schedule of a hero banner. Picked images upload on
 * save: the desktop one with the form, the phone one right after it.
 */
export function BannerForm({
  bannerId,
  defaultValues,
  imageDesktop = null,
  imageMobile = null,
  uploadFailed = false,
}: {
  bannerId?: string;
  defaultValues: BannerFormValues;
  imageDesktop?: string | null;
  imageMobile?: string | null;
  /** Set after creating a banner whose phone image didn't upload. */
  uploadFailed?: boolean;
}) {
  const id = useId();
  const router = useRouter();
  const [error, setError] = useState<BannerActionError | null>(null);
  const [saved, setSaved] = useState(false);
  const [desktopFile, setDesktopFile] = useState<File | null>(null);
  const [mobileFile, setMobileFile] = useState<File | null>(null);
  const desktopPreview = usePreview(desktopFile);
  const mobilePreview = usePreview(mobileFile);
  const [removing, startRemove] = useTransition();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<BannerFormValues>({
    resolver: zodResolver(bannerFormSchema),
    mode: "onTouched",
    defaultValues,
  });
  const dirty = isDirty || !!desktopFile || !!mobileFile;

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const pick = (set: (file: File) => void) => (file: File) => {
    setSaved(false);
    if (!isUploadableImage(file)) return setError("IMAGE_INVALID");
    setError(null);
    set(file);
  };

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    setSaved(false);
    if (!bannerId && !desktopFile) return setError("IMAGE_REQUIRED");

    const body = new FormData();
    body.set("data", JSON.stringify({ ...values, id: bannerId }));
    if (desktopFile) body.set("desktop", desktopFile);
    const result = await saveBanner(body).catch(() => failed);
    if (!result.ok) return setError(result.error);

    let mobileOk = true;
    if (mobileFile) {
      const upload = new FormData();
      upload.set("bannerId", result.id);
      upload.set("file", mobileFile);
      const uploaded = await uploadBannerMobileImage(upload).catch(
        () => failed,
      );
      mobileOk = uploaded.ok;
    }

    if (!bannerId) {
      router.push(
        `/admin/banners/${result.id}${mobileOk ? "" : "?upload=failed"}`,
      );
      return;
    }
    reset(values);
    setDesktopFile(null);
    if (mobileOk) {
      setMobileFile(null);
      setSaved(true);
    } else {
      setError("SERVER_ERROR");
    }
  });

  const removeMobile = () => {
    if (mobileFile) return setMobileFile(null);
    if (!bannerId || !window.confirm(form.confirmRemoveMobile)) return;
    setError(null);
    startRemove(async () => {
      const result = await removeBannerMobileImage(bannerId).catch(
        () => failed,
      );
      if (!result.ok) setError(result.error);
    });
  };

  const mobileSrc = mobilePreview ?? imageMobile;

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
      {uploadFailed && !saved && (
        <p
          role="alert"
          className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {form.uploadFailed}
        </p>
      )}

      <Section title={form.artwork} hint={form.artworkHint}>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <ArtworkPicker
            label={form.desktop}
            hint={form.desktopHint}
            aspect="aspect-[1440/548]"
            src={desktopPreview ?? imageDesktop}
            onPick={pick(setDesktopFile)}
            disabled={isSubmitting}
          />
          <ArtworkPicker
            label={form.mobile}
            hint={form.mobileHint}
            aspect="aspect-[390/172]"
            src={mobileSrc}
            onPick={pick(setMobileFile)}
            onRemove={mobileSrc ? removeMobile : undefined}
            removeLabel={form.removeMobile}
            disabled={isSubmitting || removing}
          />
        </div>
      </Section>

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
              {...register("title")}
              aria-invalid={errors.title ? true : undefined}
              maxLength={120}
              className={inputClass}
            />
          </Field>
          <Field
            id={`${id}-href`}
            label={form.ctaHref}
            hint={form.ctaHrefHint}
            error={errors.ctaHref}
          >
            <input
              id={`${id}-href`}
              {...register("ctaHref")}
              aria-invalid={errors.ctaHref ? true : undefined}
              maxLength={300}
              placeholder="/shop"
              autoCapitalize="none"
              spellCheck={false}
              className={inputClass}
            />
          </Field>
        </div>
        <Field
          id={`${id}-alt`}
          label={form.alt}
          hint={form.altHint}
          error={errors.alt}
        >
          <textarea
            id={`${id}-alt`}
            rows={2}
            maxLength={200}
            {...register("alt")}
            aria-invalid={errors.alt ? true : undefined}
            className={cn(inputClass, "h-auto resize-y py-3")}
          />
        </Field>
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
      </Section>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-col gap-3 border-t bg-background/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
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
            {dirty ? form.unsaved : ""}
          </span>
          <Button
            type="submit"
            variant="gold"
            size="lg"
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            {isSubmitting ? form.saving : bannerId ? form.save : form.create}
          </Button>
        </div>
      </div>
    </form>
  );
}
