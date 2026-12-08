"use client";

import { useId } from "react";
import {
  get,
  useFormContext,
  useWatch,
  type FieldErrors,
} from "react-hook-form";

import { Field } from "@/components/admin/form-fields";
import { inputClass } from "@/components/admin/form-styles";
import { adminConfig } from "@/config";
import type { MenuCollectionOption } from "@/features/navigation/admin-queries";
import type { MenuLink, NavigationValues } from "@/features/navigation/schemas";

const t = adminConfig.menus;

export type LinkPath =
  | `mainNav.${number}.link`
  | `groups.${number}.links.${number}`
  | "featured.link";

/** The suggested page paths, shared by every path input on the page. */
export const PATHS_LIST_ID = "menu-paths";

export function PathSuggestions() {
  return (
    <datalist id={PATHS_LIST_ID}>
      {t.paths.map((p) => (
        <option key={p.href} value={p.href}>
          {p.label}
        </option>
      ))}
    </datalist>
  );
}

/**
 * One menu link: a collection (picked from the list, follows its URL name)
 * or a page path, plus its label. A collection link's label may stay empty
 * to use the collection's name.
 */
export function LinkPicker({
  name,
  collections,
  labelText = t.link.label,
}: {
  name: LinkPath;
  collections: MenuCollectionOption[];
  labelText?: string;
}) {
  const id = useId();
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<NavigationValues>();
  const kind = useWatch({ control, name: `${name}.kind` });
  const collectionId = useWatch({ control, name: `${name}.collectionId` });
  const error = get(errors, name) as FieldErrors<MenuLink> | undefined;
  const chosen = collections.find((c) => c.id === collectionId);

  return (
    <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[140px_minmax(0,1fr)_minmax(0,1fr)]">
      <Field id={`${id}-kind`} label={t.link.kind}>
        <select
          id={`${id}-kind`}
          {...register(`${name}.kind`)}
          className={inputClass}
        >
          <option value="collection">{t.link.kinds.collection}</option>
          <option value="path">{t.link.kinds.path}</option>
        </select>
      </Field>

      {kind === "collection" ? (
        <Field
          id={`${id}-collection`}
          label={t.link.collection}
          error={error?.collectionId}
          hint={chosen && !chosen.isActive ? t.link.hiddenNote : undefined}
        >
          <select
            id={`${id}-collection`}
            {...register(`${name}.collectionId`)}
            aria-invalid={error?.collectionId ? true : undefined}
            className={inputClass}
          >
            <option value="">{t.link.choose}</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.isActive ? c.name : `${c.name} (${t.link.hidden})`}
              </option>
            ))}
          </select>
        </Field>
      ) : (
        <Field id={`${id}-path`} label={t.link.path} error={error?.href}>
          <input
            id={`${id}-path`}
            {...register(`${name}.href`)}
            list={PATHS_LIST_ID}
            placeholder={t.link.pathPlaceholder}
            maxLength={300}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={error?.href ? true : undefined}
            className={inputClass}
          />
        </Field>
      )}

      <Field id={`${id}-label`} label={labelText} error={error?.label}>
        <input
          id={`${id}-label`}
          {...register(`${name}.label`)}
          placeholder={
            kind === "collection"
              ? (chosen?.name ?? t.link.labelFromCollection)
              : undefined
          }
          maxLength={40}
          aria-invalid={error?.label ? true : undefined}
          className={inputClass}
        />
      </Field>
    </div>
  );
}
