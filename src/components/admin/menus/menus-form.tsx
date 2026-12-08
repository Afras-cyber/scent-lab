"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { useId, useState, useTransition } from "react";
import {
  FormProvider,
  useFieldArray,
  useForm,
  useFormContext,
  useWatch,
} from "react-hook-form";

import { Field, Section, Toggle } from "@/components/admin/form-fields";
import { inputClass } from "@/components/admin/form-styles";
import { SaveBar } from "@/components/admin/save-bar";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import type { MenuCollectionOption } from "@/features/navigation/admin-queries";
import {
  resetNavigation,
  saveNavigation,
} from "@/features/navigation/admin-actions";
import {
  MENU_LIMITS,
  navigationSchema,
  type MenuLink,
  type NavigationActionError,
  type NavigationValues,
} from "@/features/navigation/schemas";

import { LinkPicker, PATHS_LIST_ID, PathSuggestions } from "./link-picker";

const t = adminConfig.menus;
const settings = adminConfig.settings;

const emptyLink = (): MenuLink => ({
  kind: "collection",
  collectionId: "",
  href: "",
  label: "",
});

const rowClass =
  "flex flex-col gap-3 rounded-2xl bg-muted/50 p-3 sm:flex-row sm:items-start";
const emptyClass = "text-sm text-muted-foreground";

/**
 * The header menus in one form: the nav row, the Shop All columns and the
 * featured card. Saved together as the `navigation` setting.
 */
export function MenusForm({
  defaultValues,
  defaults,
  saved: savedBefore,
  change,
  collections,
}: {
  defaultValues: NavigationValues;
  /** The setup menus, restored by "Use the setup menus". */
  defaults: NavigationValues;
  saved: boolean;
  change: string;
  collections: MenuCollectionOption[];
}) {
  const id = useId();
  const [error, setError] = useState<NavigationActionError | null>(null);
  const [saved, setSaved] = useState(false);
  const [custom, setCustom] = useState(savedBefore);
  const [resetting, startReset] = useTransition();
  const form = useForm<NavigationValues>({
    resolver: zodResolver(navigationSchema),
    mode: "onTouched",
    defaultValues,
  });
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = form;
  const nav = useFieldArray({ control, name: "mainNav" });
  const groups = useFieldArray({ control, name: "groups" });
  const featuredOn = useWatch({ control, name: "featured.enabled" });
  const busy = isSubmitting || resetting;

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    setSaved(false);
    const result = await saveNavigation(values).catch(
      () => ({ ok: false, error: "SERVER_ERROR" }) as const,
    );
    if (!result.ok) return setError(result.error);
    reset(values);
    setCustom(true);
    setSaved(true);
  });

  const onReset = () => {
    if (!window.confirm(t.reset.confirm)) return;
    setError(null);
    setSaved(false);
    startReset(async () => {
      const result = await resetNavigation().catch(
        () => ({ ok: false, error: "SERVER_ERROR" }) as const,
      );
      if (!result.ok) return setError(result.error);
      reset(defaults);
      setCustom(false);
      setSaved(true);
    });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        <PathSuggestions />
        {!custom && (
          <p className="rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">
            {t.usingDefaults}
          </p>
        )}

        <Section title={t.nav.title} hint={t.nav.text}>
          {nav.fields.length === 0 && (
            <p className={emptyClass}>{t.nav.empty}</p>
          )}
          <ol className="flex flex-col gap-3">
            {nav.fields.map((field, i) => (
              <li key={field.id} className={rowClass}>
                <LinkPicker
                  name={`mainNav.${i}.link`}
                  collections={collections}
                />
                <Field
                  id={`${id}-badge-${i}`}
                  label={t.nav.badge}
                  error={errors.mainNav?.[i]?.badge}
                  className="sm:w-28"
                >
                  <input
                    id={`${id}-badge-${i}`}
                    {...register(`mainNav.${i}.badge`)}
                    placeholder={t.nav.badgePlaceholder}
                    maxLength={12}
                    className={inputClass}
                  />
                </Field>
                <RowActions
                  name={`${i + 1}`}
                  index={i}
                  count={nav.fields.length}
                  onMove={nav.move}
                  onRemove={nav.remove}
                />
              </li>
            ))}
          </ol>
          <AddButton
            disabled={nav.fields.length >= MENU_LIMITS.mainNav}
            onClick={() => nav.append({ link: emptyLink(), badge: "" })}
          >
            {t.nav.add}
          </AddButton>
        </Section>

        <Section title={t.groups.title} hint={t.groups.text}>
          {groups.fields.length === 0 && (
            <p className={emptyClass}>{t.groups.empty}</p>
          )}
          <ol className="flex flex-col gap-4">
            {groups.fields.map((field, i) => (
              <GroupCard
                key={field.id}
                index={i}
                count={groups.fields.length}
                onMove={groups.move}
                onRemove={groups.remove}
                collections={collections}
              />
            ))}
          </ol>
          <AddButton
            disabled={groups.fields.length >= MENU_LIMITS.groups}
            onClick={() =>
              groups.append({
                title: "",
                links: [emptyLink()],
                viewAllHref: "",
              })
            }
          >
            {t.groups.add}
          </AddButton>
        </Section>

        <Section title={t.featured.title} hint={t.featured.text}>
          <Toggle
            label={t.featured.enabled}
            hint={t.featured.enabledHint}
            {...register("featured.enabled")}
          />
          {featuredOn && (
            <>
              <div className="grid gap-5 sm:grid-cols-3">
                <Field
                  id={`${id}-eyebrow`}
                  label={t.featured.eyebrow}
                  error={errors.featured?.eyebrow}
                >
                  <input
                    id={`${id}-eyebrow`}
                    {...register("featured.eyebrow")}
                    placeholder={t.featured.eyebrowPlaceholder}
                    maxLength={30}
                    className={inputClass}
                  />
                </Field>
                <Field
                  id={`${id}-heading`}
                  label={t.featured.heading}
                  error={errors.featured?.title}
                >
                  <input
                    id={`${id}-heading`}
                    {...register("featured.title")}
                    placeholder={t.featured.headingPlaceholder}
                    maxLength={40}
                    className={inputClass}
                  />
                </Field>
                <Field
                  id={`${id}-body`}
                  label={t.featured.body}
                  error={errors.featured?.text}
                >
                  <input
                    id={`${id}-body`}
                    {...register("featured.text")}
                    placeholder={t.featured.bodyPlaceholder}
                    maxLength={80}
                    className={inputClass}
                  />
                </Field>
              </div>
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-3 text-sm font-semibold text-heading">
                  {t.featured.button}
                </legend>
                <LinkPicker
                  name="featured.link"
                  collections={collections}
                  labelText={t.link.buttonLabel}
                />
              </fieldset>
            </>
          )}
        </Section>

        <SaveBar>
          {error && (
            <p
              role="alert"
              className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              {t.errors[error]}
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
            <div className="flex flex-wrap gap-2">
              {custom && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={onReset}
                >
                  {resetting && (
                    <Loader2 className="animate-spin" aria-hidden />
                  )}
                  {t.reset.button}
                </Button>
              )}
              <Button type="submit" variant="gold" disabled={busy}>
                {isSubmitting && (
                  <Loader2 className="animate-spin" aria-hidden />
                )}
                {isSubmitting ? settings.saving : t.save}
              </Button>
            </div>
          </div>
        </SaveBar>
      </form>
    </FormProvider>
  );
}

/** One Shop All column: title, its links and an optional "View all". */
function GroupCard({
  index,
  count,
  onMove,
  onRemove,
  collections,
}: {
  index: number;
  count: number;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  collections: MenuCollectionOption[];
}) {
  const id = useId();
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<NavigationValues>();
  const links = useFieldArray({ control, name: `groups.${index}.links` });
  const title = useWatch({ control, name: `groups.${index}.title` });
  const error = errors.groups?.[index];
  const linksError = error?.links?.root?.message ?? error?.links?.message;

  return (
    <li className="flex flex-col gap-4 rounded-2xl border p-4">
      <div className="flex items-start gap-3">
        <Field
          id={`${id}-title`}
          label={t.groups.columnTitle}
          error={error?.title}
          className="flex-1"
        >
          <input
            id={`${id}-title`}
            {...register(`groups.${index}.title`)}
            placeholder={t.groups.columnTitlePlaceholder}
            maxLength={30}
            className={inputClass}
          />
        </Field>
        <RowActions
          name={title || `${t.groups.column} ${index + 1}`}
          index={index}
          count={count}
          onMove={onMove}
          onRemove={onRemove}
          removeLabel={t.groups.remove}
        />
      </div>

      <ol className="flex flex-col gap-3">
        {links.fields.map((field, j) => (
          <li key={field.id} className={rowClass}>
            <LinkPicker
              name={`groups.${index}.links.${j}`}
              collections={collections}
            />
            <RowActions
              name={`${title || t.groups.column} ${j + 1}`}
              index={j}
              count={links.fields.length}
              onMove={links.move}
              onRemove={links.remove}
            />
          </li>
        ))}
      </ol>
      {linksError && <p className="text-xs text-destructive">{linksError}</p>}
      <AddButton
        disabled={links.fields.length >= MENU_LIMITS.links}
        onClick={() => links.append(emptyLink())}
      >
        {t.groups.addLink}
      </AddButton>

      <Field
        id={`${id}-all`}
        label={t.groups.viewAll}
        hint={t.groups.viewAllHint}
        error={error?.viewAllHref}
        className="sm:max-w-sm"
      >
        <input
          id={`${id}-all`}
          {...register(`groups.${index}.viewAllHref`)}
          list={PATHS_LIST_ID}
          placeholder="/collections"
          maxLength={300}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className={inputClass}
        />
      </Field>
    </li>
  );
}

function RowActions({
  name,
  index,
  count,
  onMove,
  onRemove,
  removeLabel = t.remove,
}: {
  /** For the buttons' accessible names. */
  name: string;
  index: number;
  count: number;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  removeLabel?: string;
}) {
  return (
    <div className="flex shrink-0 gap-1 self-end sm:mt-7 sm:self-start">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`${t.moveUp}: ${name}`}
        disabled={index === 0}
        onClick={() => onMove(index, index - 1)}
      >
        <ArrowUp aria-hidden />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`${t.moveDown}: ${name}`}
        disabled={index === count - 1}
        onClick={() => onMove(index, index + 1)}
      >
        <ArrowDown aria-hidden />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`${removeLabel}: ${name}`}
        onClick={() => onRemove(index)}
        className="text-destructive hover:text-destructive"
      >
        <Trash2 aria-hidden />
      </Button>
    </div>
  );
}

function AddButton({
  disabled,
  onClick,
  children,
}: {
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={disabled}
      onClick={onClick}
      className="self-start"
    >
      <Plus aria-hidden />
      {children}
    </Button>
  );
}
