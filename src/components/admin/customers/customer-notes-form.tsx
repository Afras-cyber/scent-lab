"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, Plus, X } from "lucide-react";
import { useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Field, Section } from "@/components/admin/form-fields";
import { inputClass, labelClass } from "@/components/admin/form-styles";
import { SaveBar } from "@/components/admin/save-bar";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { saveCustomerNotes } from "@/features/customers/admin-actions";
import {
  customerNotesSchema,
  MAX_CUSTOMER_TAGS,
  normalizeTag,
  type CustomerActionError,
  type CustomerNotesInput,
  type CustomerNotesValues,
} from "@/features/customers/schemas";
import { cn } from "@/lib/utils";

const copy = adminConfig.customers;
const t = copy.notes;
const settings = adminConfig.settings;

/** Staff notes and tags on a customer. */
export function CustomerNotesForm({
  customerId,
  defaultValues,
  knownTags,
  change,
}: {
  customerId: string;
  defaultValues: CustomerNotesValues;
  /** Tags already used on other customers, offered as suggestions. */
  knownTags: string[];
  change: string;
}) {
  const id = useId();
  const [error, setError] = useState<CustomerActionError | null>(null);
  const [saved, setSaved] = useState(false);
  const [draft, setDraft] = useState("");
  const {
    register,
    control,
    setValue,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<CustomerNotesInput, unknown, CustomerNotesValues>({
    resolver: zodResolver(customerNotesSchema),
    mode: "onTouched",
    defaultValues,
  });
  const tags = useWatch({ control, name: "tags" });
  const full = tags.length >= MAX_CUSTOMER_TAGS;
  const suggestions = [...new Set([...t.suggested, ...knownTags])].filter(
    (s) => !tags.includes(s),
  );

  const addTag = (raw: string) => {
    const tag = normalizeTag(raw).slice(0, 24);
    if (!tag || tags.includes(tag) || full) return;
    setValue("tags", [...tags, tag], { shouldDirty: true });
    setDraft("");
  };
  const removeTag = (tag: string) =>
    setValue(
      "tags",
      tags.filter((x) => x !== tag),
      { shouldDirty: true },
    );

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    setSaved(false);
    const result = await saveCustomerNotes(customerId, values).catch(
      () => ({ ok: false, error: "SERVER_ERROR" }) as const,
    );
    if (!result.ok) return setError(result.error);
    reset(values);
    setSaved(true);
  });

  const tagsError = errors.tags?.message ?? errors.tags?.root?.message;

  return (
    <form onSubmit={onSubmit} noValidate>
      <Section title={t.title} hint={t.text}>
        <Field id={`${id}-notes`} label={t.notes} error={errors.notes}>
          <textarea
            id={`${id}-notes`}
            {...register("notes")}
            rows={4}
            maxLength={1000}
            placeholder={t.notesPlaceholder}
            className={cn(inputClass, "h-auto min-h-28 py-3")}
          />
        </Field>

        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-tag`} className={labelClass}>
            {t.tags}
          </label>
          {tags.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <li key={tag}>
                  <span className="inline-flex h-8 items-center gap-1 rounded-full bg-gold/15 pr-1 pl-3 text-sm font-semibold text-gold-ink">
                    {tag}
                    <button
                      type="button"
                      aria-label={`${t.removeTag}: ${tag}`}
                      onClick={() => removeTag(tag)}
                      className="inline-flex size-6 items-center justify-center rounded-full hover:bg-gold/20"
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <input
              id={`${id}-tag`}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTag(draft);
                }
              }}
              disabled={full}
              maxLength={24}
              placeholder={t.tagsPlaceholder}
              autoComplete="off"
              className={cn(inputClass, "sm:max-w-xs")}
            />
            <Button
              type="button"
              variant="outline"
              className="h-11"
              disabled={full || !normalizeTag(draft)}
              onClick={() => addTag(draft)}
            >
              <Plus aria-hidden />
              {t.addTag}
            </Button>
          </div>
          {tagsError && <p className="text-xs text-destructive">{tagsError}</p>}
          {suggestions.length > 0 && !full && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {t.suggestions}
              </span>
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => addTag(s)}
                  className="inline-flex h-7 items-center rounded-full border bg-card px-3 text-xs text-heading hover:bg-muted"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        <SaveBar variant="card">
          {error && (
            <p
              role="alert"
              className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              {copy.errors[error]}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {saved && !isDirty ? (
              <p
                role="status"
                className="flex items-center gap-2 text-sm font-medium text-whatsapp"
              >
                <CheckCircle2 className="size-4" aria-hidden />
                {settings.saved}
              </p>
            ) : (
              <span className="text-sm text-muted-foreground">
                {isDirty ? settings.unsaved : change}
              </span>
            )}
            <Button type="submit" variant="gold" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
              {isSubmitting ? settings.saving : t.save}
            </Button>
          </div>
        </SaveBar>
      </Section>
    </form>
  );
}
