"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type ReactNode } from "react";
import {
  Controller,
  useFieldArray,
  useForm,
  useWatch,
  type FieldError,
} from "react-hook-form";

import { inputClass, labelClass } from "@/components/admin/form-styles";
import { Button } from "@/components/ui/button";
import { adminConfig, siteConfig } from "@/config";
import type { ProductFormOptions } from "@/features/products/admin-queries";
import { createNote, saveProduct } from "@/features/products/admin-actions";
import {
  GENDERS,
  NOTE_TIERS,
  OCCASIONS,
  productFormSchema,
  SEASONS,
  slugify,
  type ProductActionError,
  type ProductFormValues,
} from "@/features/products/schemas";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.products;
const form = copy.form;

const levelValue = (v: unknown) => (v === "" || v === null ? null : Number(v));

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5 rounded-[20px] border bg-card p-5 lg:p-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-serif text-lg font-semibold text-heading">
          {title}
        </h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
  className,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: FieldError;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      {error?.message ? (
        <p className="text-xs text-destructive">{error.message}</p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

/** Pill toggles for a list of values (collections, occasions, seasons). */
function Chips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string; muted?: boolean }[];
  value: T[];
  onChange: (value: T[]) => void;
  label: string;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className={cn(labelClass, "mb-2")}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() =>
                onChange(
                  on ? value.filter((v) => v !== o.value) : [...value, o.value],
                )
              }
              className={cn(
                "inline-flex h-9 items-center rounded-full px-4 text-sm transition-colors",
                on
                  ? "bg-brand-deep font-semibold text-brand-foreground"
                  : "border bg-card text-heading hover:bg-muted",
                o.muted && !on && "text-muted-foreground",
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function Toggle({
  label,
  hint,
  ...input
}: { label: string; hint?: string } & React.ComponentProps<"input">) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="peer sr-only" {...input} />
      <span
        aria-hidden
        className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-muted-foreground/30 transition-colors peer-checked:bg-brand-deep peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/40 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
      />
      <span className="flex flex-col">
        <span className="text-sm font-semibold text-heading">{label}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );
}

/**
 * The admin product form: basics, sizes, visibility and the scent profile,
 * saved together by `save_product`. Remounted (keyed by the product's
 * updated_at) after every save, so stock always starts from the database.
 */
export function ProductForm({
  productId,
  defaultValues,
  options,
  onSaved,
}: {
  productId?: string;
  defaultValues: ProductFormValues;
  options: ProductFormOptions;
  onSaved?: () => void;
}) {
  const id = useId();
  const router = useRouter();
  const [error, setError] = useState<ProductActionError | null>(null);
  const [notes, setNotes] = useState(options.notes);
  const [newNote, setNewNote] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  // New products take their URL name from the name until it's edited.
  const [slugTouched, setSlugTouched] = useState(Boolean(productId));

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    mode: "onTouched",
    defaultValues,
  });
  const variants = useFieldArray({ control, name: "variants" });
  const noteFields = useFieldArray({ control, name: "notes" });
  const slug = useWatch({ control, name: "slug" });
  const pickedNotes = useWatch({ control, name: "notes" });

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!isDirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    let result;
    try {
      result = await saveProduct({ ...values, id: productId });
    } catch {
      result = { ok: false as const, error: "SERVER_ERROR" as const };
    }
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (productId) onSaved?.();
    else router.push(`/admin/products/${result.id}`);
  });

  const addNote = async () => {
    setAddingNote(true);
    const result = await createNote(newNote).catch(() => null);
    setAddingNote(false);
    if (!result?.ok) {
      setError(result?.error ?? "SERVER_ERROR");
      return;
    }
    const { note } = result;
    setNotes((all) =>
      all.some((n) => n.id === note.id)
        ? all
        : [...all, note].sort((a, b) => a.name.localeCompare(b.name)),
    );
    if (!pickedNotes.some((n) => n.noteId === note.id)) {
      noteFields.append({ noteId: note.id, tier: "" });
    }
    setNewNote("");
  };

  const noteName = (noteId: string) =>
    notes.find((n) => n.id === noteId)?.name ?? "";
  const levels = [
    ["projection", form.projection],
    ["sweetness", form.sweetness],
    ["freshness", form.freshness],
  ] as const;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <Section title={form.basics}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={`${id}-name`} label={form.name} error={errors.name}>
            <input
              id={`${id}-name`}
              {...register("name", {
                onChange: (e) => {
                  if (!slugTouched) {
                    setValue("slug", slugify(e.target.value), {
                      shouldDirty: true,
                    });
                  }
                },
              })}
              aria-invalid={errors.name ? true : undefined}
              maxLength={120}
              className={inputClass}
            />
          </Field>
          <Field
            id={`${id}-slug`}
            label={form.slug}
            error={errors.slug}
            hint={fillMessage(form.slugHint, {
              url: `${siteConfig.url.replace(/^https?:\/\//, "")}/product/${slug || "…"}`,
            })}
          >
            <input
              id={`${id}-slug`}
              {...register("slug", {
                onChange: () => setSlugTouched(true),
              })}
              aria-invalid={errors.slug ? true : undefined}
              maxLength={120}
              autoCapitalize="none"
              spellCheck={false}
              className={inputClass}
            />
          </Field>
        </div>
        <Field
          id={`${id}-short`}
          label={form.shortDescription}
          hint={form.shortDescriptionHint}
          error={errors.shortDescription}
        >
          <textarea
            id={`${id}-short`}
            rows={2}
            maxLength={300}
            {...register("shortDescription")}
            className={cn(inputClass, "h-auto resize-none py-3")}
          />
        </Field>
        <Field
          id={`${id}-description`}
          label={form.description}
          error={errors.description}
        >
          <textarea
            id={`${id}-description`}
            rows={6}
            maxLength={5000}
            {...register("description")}
            className={cn(inputClass, "h-auto resize-y py-3")}
          />
        </Field>
      </Section>

      <Section title={form.sizes} hint={form.sizesHint}>
        <ul className="flex flex-col gap-4">
          {variants.fields.map((field, i) => {
            const e = errors.variants?.[i];
            return (
              <li
                key={field.id}
                className="flex flex-col gap-4 rounded-2xl border bg-background/50 p-4"
              >
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[2fr_1.2fr_1fr_1fr_0.8fr]">
                  <Field
                    id={`${id}-v${i}-label`}
                    label={form.variant.label}
                    error={e?.label}
                  >
                    <input
                      id={`${id}-v${i}-label`}
                      {...register(`variants.${i}.label`)}
                      placeholder={form.variant.labelPlaceholder}
                      maxLength={60}
                      aria-invalid={e?.label ? true : undefined}
                      className={inputClass}
                    />
                  </Field>
                  <Field
                    id={`${id}-v${i}-sku`}
                    label={form.variant.sku}
                    error={e?.sku}
                  >
                    <input
                      id={`${id}-v${i}-sku`}
                      {...register(`variants.${i}.sku`)}
                      maxLength={40}
                      autoCapitalize="characters"
                      spellCheck={false}
                      className={cn(inputClass, "uppercase")}
                    />
                  </Field>
                  <Field
                    id={`${id}-v${i}-price`}
                    label={form.variant.price}
                    error={e?.price}
                  >
                    <input
                      id={`${id}-v${i}-price`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      {...register(`variants.${i}.price`, {
                        valueAsNumber: true,
                      })}
                      aria-invalid={e?.price ? true : undefined}
                      className={cn(inputClass, "tabular-nums")}
                    />
                  </Field>
                  <Field
                    id={`${id}-v${i}-compare`}
                    label={form.variant.compareAt}
                    error={e?.compareAt}
                  >
                    <input
                      id={`${id}-v${i}-compare`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      title={form.variant.compareAtHint}
                      {...register(`variants.${i}.compareAt`, {
                        setValueAs: levelValue,
                      })}
                      aria-invalid={e?.compareAt ? true : undefined}
                      className={cn(inputClass, "tabular-nums")}
                    />
                  </Field>
                  <Field
                    id={`${id}-v${i}-stock`}
                    label={form.variant.stock}
                    error={e?.stock}
                  >
                    <input
                      id={`${id}-v${i}-stock`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      {...register(`variants.${i}.stock`, {
                        valueAsNumber: true,
                      })}
                      aria-invalid={e?.stock ? true : undefined}
                      className={cn(inputClass, "tabular-nums")}
                    />
                  </Field>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Toggle
                    label={form.variant.active}
                    {...register(`variants.${i}.isActive`)}
                  />
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={form.variant.moveUp}
                      disabled={i === 0}
                      onClick={() => variants.move(i, i - 1)}
                    >
                      <ArrowUp aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={form.variant.moveDown}
                      disabled={i === variants.fields.length - 1}
                      onClick={() => variants.move(i, i + 1)}
                    >
                      <ArrowDown aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={form.variant.remove}
                      disabled={variants.fields.length === 1}
                      onClick={() => variants.remove(i)}
                      className="text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        {errors.variants?.root?.message && (
          <p className="text-xs text-destructive">
            {errors.variants.root.message}
          </p>
        )}
        <Button
          type="button"
          variant="outline"
          className="self-start"
          disabled={variants.fields.length >= 20}
          onClick={() =>
            variants.append({
              label: "",
              sku: "",
              price: 0,
              compareAt: null,
              stock: 0,
              isActive: true,
            })
          }
        >
          <Plus aria-hidden />
          {form.variant.add}
        </Button>
      </Section>

      <Section title={form.organise}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Toggle
            label={form.isActive}
            hint={form.isActiveHint}
            {...register("isActive")}
          />
          <Toggle
            label={form.isFeatured}
            hint={form.isFeaturedHint}
            {...register("isFeatured")}
          />
        </div>
        <Field id={`${id}-gender`} label={form.gender} className="sm:max-w-xs">
          <select
            id={`${id}-gender`}
            {...register("gender")}
            className={inputClass}
          >
            <option value="">{form.genderNone}</option>
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {form.genders[g]}
              </option>
            ))}
          </select>
        </Field>
        <Controller
          control={control}
          name="collectionIds"
          render={({ field }) => (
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
          )}
        />
        <Controller
          control={control}
          name="occasions"
          render={({ field }) => (
            <Chips
              label={form.occasions}
              value={field.value}
              onChange={field.onChange}
              options={OCCASIONS.map((o) => ({
                value: o,
                label: form.occasionLabels[o],
              }))}
            />
          )}
        />
      </Section>

      <Section title={form.scent}>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <span className={labelClass}>{form.notes}</span>
            <span className="text-xs text-muted-foreground">
              {form.notesHint}
            </span>
          </div>
          {noteFields.fields.length > 0 && (
            <ul className="flex flex-col gap-2">
              {noteFields.fields.map((field, i) => (
                <li
                  key={field.id}
                  className="flex items-center gap-2 rounded-2xl border bg-background/50 py-1.5 pr-1.5 pl-4"
                >
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-heading">
                    {noteName(field.noteId)}
                  </span>
                  <label htmlFor={`${id}-n${i}-tier`} className="sr-only">
                    {form.noteTier}
                  </label>
                  <select
                    id={`${id}-n${i}-tier`}
                    {...register(`notes.${i}.tier`)}
                    className="h-9 rounded-full border border-input bg-card px-3 text-sm"
                  >
                    <option value="">{form.noteNoTier}</option>
                    {NOTE_TIERS.map((t) => (
                      <option key={t} value={t}>
                        {form.tiers[t]}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={form.variant.moveUp}
                    disabled={i === 0}
                    onClick={() => noteFields.move(i, i - 1)}
                  >
                    <ArrowUp aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={form.noteRemove}
                    onClick={() => noteFields.remove(i)}
                  >
                    <X aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor={`${id}-note-pick`} className="sr-only">
              {form.notePick}
            </label>
            <select
              id={`${id}-note-pick`}
              value=""
              onChange={(e) => {
                if (e.target.value) {
                  noteFields.append({ noteId: e.target.value, tier: "" });
                }
              }}
              className={cn(inputClass, "sm:max-w-xs")}
            >
              <option value="">{form.notePick}</option>
              {notes
                .filter((n) => !pickedNotes.some((p) => p.noteId === n.id))
                .map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
            </select>
            <div className="flex flex-1 gap-2">
              <label htmlFor={`${id}-note-new`} className="sr-only">
                {form.noteNew}
              </label>
              <input
                id={`${id}-note-new`}
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (newNote.trim().length >= 2) void addNote();
                  }
                }}
                placeholder={form.noteNew}
                maxLength={40}
                className={inputClass}
              />
              <Button
                type="button"
                variant="outline"
                disabled={newNote.trim().length < 2 || addingNote}
                onClick={addNote}
              >
                {addingNote ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <Plus aria-hidden />
                )}
                {form.noteCreate}
              </Button>
            </div>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id={`${id}-conc`}
            label={form.concentration}
            error={errors.concentration}
          >
            <input
              id={`${id}-conc`}
              {...register("concentration")}
              placeholder={form.concentrationPlaceholder}
              maxLength={60}
              className={inputClass}
            />
          </Field>
          <Field
            id={`${id}-long`}
            label={form.longevity}
            error={errors.longevity}
          >
            <input
              id={`${id}-long`}
              {...register("longevity")}
              placeholder={form.longevityPlaceholder}
              maxLength={60}
              className={inputClass}
            />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          {levels.map(([name, label]) => (
            <Field key={name} id={`${id}-${name}`} label={label}>
              <select
                id={`${id}-${name}`}
                {...register(name, { setValueAs: levelValue })}
                className={inputClass}
              >
                <option value="">{form.levelNone}</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </select>
            </Field>
          ))}
        </div>
        <Controller
          control={control}
          name="seasons"
          render={({ field }) => (
            <Chips
              label={form.seasons}
              value={field.value}
              onChange={field.onChange}
              options={SEASONS.map((s) => ({
                value: s,
                label: form.seasonLabels[s],
              }))}
            />
          )}
        />
        <Field
          id={`${id}-story`}
          label={form.scentStory}
          hint={form.scentStoryHint}
          error={errors.scentStory}
        >
          <textarea
            id={`${id}-story`}
            rows={4}
            maxLength={2000}
            {...register("scentStory")}
            className={cn(inputClass, "h-auto resize-y py-3")}
          />
        </Field>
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
            {isDirty ? form.unsaved : ""}
          </span>
          <Button
            type="submit"
            variant="gold"
            size="lg"
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            {isSubmitting ? form.saving : productId ? form.save : form.create}
          </Button>
        </div>
      </div>
    </form>
  );
}
