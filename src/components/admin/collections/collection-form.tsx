"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { SaveBar } from "@/components/admin/save-bar";
import { Field, Section, Toggle } from "@/components/admin/form-fields";
import { inputClass } from "@/components/admin/form-styles";
import { Button } from "@/components/ui/button";
import { adminConfig, productConfig, siteConfig } from "@/config";
import { decantText } from "@/features/catalog/decant";
import { saveCollection } from "@/features/collections/admin-actions";
import {
  collectionFormSchema,
  type CollectionActionError,
  type CollectionFormValues,
} from "@/features/collections/schemas";
import { slugify } from "@/features/products/schemas";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.collections;
const form = copy.form;

/** Name, URL name, description and visibility of a collection. */
export function CollectionForm({
  collectionId,
  defaultValues,
}: {
  collectionId?: string;
  defaultValues: CollectionFormValues;
}) {
  const id = useId();
  const router = useRouter();
  const [error, setError] = useState<CollectionActionError | null>(null);
  const [saved, setSaved] = useState(false);
  // New collections take their URL name from the name until it's edited.
  const [slugTouched, setSlugTouched] = useState(Boolean(collectionId));

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<CollectionFormValues>({
    resolver: zodResolver(collectionFormSchema),
    mode: "onTouched",
    defaultValues,
  });
  const slug = useWatch({ control, name: "slug" });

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
    let result;
    try {
      result = await saveCollection({ ...values, id: collectionId });
    } catch {
      result = { ok: false as const, error: "SERVER_ERROR" as const };
    }
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (collectionId) {
      reset(values);
      setSaved(true);
    } else {
      router.push(`/admin/collections/${result.id}`);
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
              {...register("name", {
                onChange: (e) => {
                  if (!slugTouched) {
                    setValue("slug", slugify(e.target.value).slice(0, 80), {
                      shouldDirty: true,
                    });
                  }
                },
              })}
              aria-invalid={errors.name ? true : undefined}
              maxLength={80}
              className={inputClass}
            />
          </Field>
          <Field
            id={`${id}-slug`}
            label={form.slug}
            error={errors.slug}
            hint={
              fillMessage(form.slugHint, {
                url: `${siteConfig.url.replace(/^https?:\/\//, "")}/collections/${slug || "…"}`,
              }) +
              (slug === productConfig.decantBadge.collectionSlug
                ? ` ${fillMessage(form.decantHint, { label: decantText(productConfig.decantBadge) })}`
                : "")
            }
          >
            <input
              id={`${id}-slug`}
              {...register("slug", {
                onChange: () => setSlugTouched(true),
              })}
              aria-invalid={errors.slug ? true : undefined}
              maxLength={80}
              autoCapitalize="none"
              spellCheck={false}
              className={inputClass}
            />
          </Field>
        </div>
        <Field
          id={`${id}-description`}
          label={form.description}
          hint={form.descriptionHint}
          error={errors.description}
        >
          <textarea
            id={`${id}-description`}
            rows={2}
            maxLength={300}
            {...register("description")}
            className={cn(inputClass, "h-auto resize-y py-3")}
          />
        </Field>
        <Toggle
          label={form.isActive}
          hint={form.isActiveHint}
          {...register("isActive")}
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
            {isSubmitting
              ? form.saving
              : collectionId
                ? form.save
                : form.create}
          </Button>
        </div>
      </SaveBar>
    </form>
  );
}
