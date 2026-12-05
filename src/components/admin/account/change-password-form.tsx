"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";

import { Field, Section } from "@/components/admin/form-fields";
import { inputClass } from "@/components/admin/form-styles";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { changeOwnPassword } from "@/features/account/actions";
import {
  changePasswordSchema,
  type AccountActionError,
  type ChangePasswordValues,
} from "@/features/account/schemas";

const copy = adminConfig.account;
const t = copy.password;

/** Your own new password, checked against the current one. Signs you out. */
export function ChangePasswordForm({ changed }: { changed: string }) {
  const id = useId();
  const router = useRouter();
  const [error, setError] = useState<AccountActionError | null>(null);
  const {
    register,
    handleSubmit,
    resetField,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    mode: "onTouched",
    defaultValues: { current: "", password: "", confirm: "" },
  });

  const onSubmit = handleSubmit(
    async (values) => {
      setError(null);
      const result = await changeOwnPassword(values).catch(
        () => ({ ok: false, error: "SERVER_ERROR" }) as const,
      );
      if (!result.ok) {
        setError(result.error);
        if (result.error === "WRONG_PASSWORD") {
          resetField("current");
          setFocus("current");
        }
        return;
      }
      // Your sessions just ended: re-rendering sends you to sign in.
      router.refresh();
      // A try the browser refuses clears the last server error too.
    },
    () => setError(null),
  );

  const fields = [
    {
      name: "current",
      label: t.current,
      autoComplete: "current-password",
    },
    {
      name: "password",
      label: t.new,
      hint: t.newHint,
      autoComplete: "new-password",
    },
    { name: "confirm", label: t.confirm, autoComplete: "new-password" },
  ] as const;

  return (
    <form onSubmit={onSubmit} noValidate>
      <Section title={t.title} hint={t.text}>
        {fields.map((f) => (
          <Field
            key={f.name}
            id={`${id}-${f.name}`}
            label={f.label}
            hint={"hint" in f ? f.hint : undefined}
            error={errors[f.name]}
          >
            <input
              id={`${id}-${f.name}`}
              type="password"
              {...register(f.name)}
              aria-invalid={errors[f.name] ? true : undefined}
              autoComplete={f.autoComplete}
              className={inputClass}
            />
          </Field>
        ))}
        {error && (
          <p
            role="alert"
            className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {copy.errors[error]}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">{changed}</span>
          <Button type="submit" variant="outline" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            {isSubmitting ? t.saving : t.save}
          </Button>
        </div>
      </Section>
    </form>
  );
}
