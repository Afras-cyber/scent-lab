"use client";

import { Loader2, LogIn } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useActionState, useId } from "react";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { login, type LoginState } from "@/features/admin-auth/actions";

const copy = adminConfig.login;

const inputClass =
  "h-12 w-full rounded-2xl border border-input bg-card px-4 text-[15px] text-heading outline-none placeholder:text-muted-foreground/80 focus-visible:border-gold focus-visible:ring-[3px] focus-visible:ring-ring/30";

export function LoginForm() {
  const id = useId();
  const next = useSearchParams().get("next") ?? "";
  const [state, action, pending] = useActionState<LoginState, FormData>(
    login,
    {},
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <div className="flex flex-col gap-2">
        <label
          htmlFor={`${id}-email`}
          className="text-sm font-semibold text-heading"
        >
          {copy.email}
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="username"
          required
          className={inputClass}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label
          htmlFor={`${id}-password`}
          className="text-sm font-semibold text-heading"
        >
          {copy.password}
        </label>
        <input
          id={`${id}-password`}
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </div>
      {state.error && (
        <p
          role="alert"
          className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {copy.errors[state.error]}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending} className="mt-1">
        {pending ? (
          <Loader2 className="size-5 animate-spin" aria-hidden />
        ) : (
          <LogIn aria-hidden />
        )}
        {pending ? copy.submitting : copy.submit}
      </Button>
    </form>
  );
}
