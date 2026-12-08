"use client";

// Before any form validates (see the file).
import "@/lib/zod-config";
import { zodResolver } from "@hookform/resolvers/zod";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { Box, Loader2, MessageCircle } from "lucide-react";
import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { featuresConfig, trackConfig } from "@/config";
import { fetchTrackedOrder, useTrackedOrder } from "@/features/track/hooks";
import {
  trackFormSchema,
  type TrackedOrder,
  type TrackError,
  type TrackFormValues,
} from "@/features/track/schemas";
import { normalizeLkPhone } from "@/lib/phone";
import { publicEnv } from "@/lib/public-env";
import { TURNSTILE_ACTIONS } from "@/lib/turnstile-core";
import { waLink } from "@/lib/whatsapp/link";

import { TrackedOrderView } from "./tracked-order";

const copy = trackConfig;

const turnstileSiteKey = featuresConfig.turnstile
  ? publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  : undefined;

const inputClass =
  "h-12 w-full rounded-2xl border border-input bg-card px-4 text-[15px] text-heading outline-none placeholder:text-muted-foreground/80 focus-visible:border-gold focus-visible:ring-[3px] focus-visible:ring-ring/30 aria-invalid:border-destructive";

type Lookup = { code: string; phone: string; order: TrackedOrder };

const noSubscribe = () => () => {};

/** `?link=expired`: sent here by /api/invoices after an expired PDF link. */
function useExpiredLink() {
  return useSyncExternalStore(
    noSubscribe,
    () => new URLSearchParams(window.location.search).get("link") === "expired",
    () => false,
  );
}

/**
 * Track Order form and result (spec §12). Prefilled from `?code=` (success
 * page) or `#order=…&phone=…` (home card; a fragment never reaches the
 * server), and looked up at once when both are there. After a lookup that
 * found nothing, the next try needs a Turnstile check.
 */
export function TrackOrder() {
  const id = useId();
  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TrackFormValues>({
    resolver: zodResolver(trackFormSchema),
    defaultValues: { code: "", phone: "" },
  });
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [error, setError] = useState<TrackError | null>(null);
  const [challenge, setChallenge] = useState(false);
  const expiredLink = useExpiredLink();
  const [searched, setSearched] = useState(false);
  const turnstileRef = useRef<TurnstileInstance>(undefined);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const needsToken = challenge && Boolean(turnstileSiteKey);
  const verifying = needsToken && !turnstileToken;

  const { data: order } = useTrackedOrder(lookup);

  async function lookUp(values: TrackFormValues) {
    setError(null);
    setSearched(true);
    const result = await fetchTrackedOrder({
      ...values,
      turnstileToken: needsToken ? (turnstileToken ?? undefined) : undefined,
    });
    if (needsToken) {
      setTurnstileToken(null);
      turnstileRef.current?.reset();
    }
    if (result.ok) {
      setChallenge(false);
      setLookup({
        code: result.order.code,
        phone: normalizeLkPhone(values.phone)!,
        order: result.order,
      });
      requestAnimationFrame(() =>
        resultRef.current?.scrollIntoView({ behavior: "smooth" }),
      );
      return;
    }
    if (result.challenge) setChallenge(true);
    setError(result.error);
  }

  // Built per submit, not during render: it touches the Turnstile ref.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => handleSubmit(lookUp)(e);

  const prefill = useEffectEvent(() => {
    const { search, hash, pathname } = window.location;
    const fragment = new URLSearchParams(hash.slice(1));
    const code =
      fragment.get("order") ?? new URLSearchParams(search).get("code");
    const phone = fragment.get("phone");
    // Drop the phone from the address bar and history.
    if (hash) window.history.replaceState(null, "", pathname + search);
    if (code) setValue("code", code);
    if (phone) setValue("phone", phone);
    if (code && phone) void handleSubmit(lookUp)();
    else if (code) setFocus("phone");
  });
  useEffect(() => prefill(), []);

  function trackAnother() {
    setLookup(null);
    setError(null);
    reset({ code: "", phone: "" });
    formRef.current?.scrollIntoView({ behavior: "smooth" });
    setFocus("code");
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <form
        ref={formRef}
        onSubmit={onSubmit}
        noValidate
        className="flex scroll-mt-24 flex-col gap-4 rounded-[20px] border bg-card p-5 sm:p-8"
      >
        <h2 className="text-lg font-semibold text-heading">
          {copy.form.title}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {(["code", "phone"] as const).map((name) => {
            const message = errors[name]?.message;
            return (
              <div key={name} className="flex min-w-0 flex-col gap-2">
                <label
                  htmlFor={`${id}-${name}`}
                  className="text-sm font-semibold text-heading"
                >
                  {copy.form[name].label}
                </label>
                <input
                  id={`${id}-${name}`}
                  {...register(name)}
                  placeholder={copy.form[name].placeholder}
                  aria-invalid={message ? true : undefined}
                  aria-describedby={message ? `${id}-${name}-error` : undefined}
                  className={inputClass}
                  {...(name === "phone"
                    ? { type: "tel", inputMode: "tel", autoComplete: "tel" }
                    : { autoComplete: "off", autoCapitalize: "characters" })}
                />
                {message && (
                  <p
                    id={`${id}-${name}-error`}
                    className="text-xs text-destructive"
                  >
                    {message}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {expiredLink && !searched && (
          <p className="rounded-2xl bg-muted px-4 py-3 text-sm text-heading">
            {copy.expiredLink}
          </p>
        )}

        {needsToken && (
          <Turnstile
            ref={turnstileRef}
            siteKey={turnstileSiteKey!}
            options={{ action: TURNSTILE_ACTIONS.track, size: "flexible" }}
            onSuccess={(token) => {
              setTurnstileToken(token);
              setError((e) => (e === "CHALLENGE_REQUIRED" ? null : e));
            }}
            onExpire={() => setTurnstileToken(null)}
            onError={() => setTurnstileToken(null)}
          />
        )}

        {error && (
          <div
            role="alert"
            className="flex flex-col gap-1 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {copy.errors[error]}
            {(error === "NOT_FOUND" || error === "SERVER_ERROR") && (
              <a
                href={waLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-whatsapp hover:underline"
              >
                <MessageCircle className="size-4" aria-hidden />
                Chat on WhatsApp
              </a>
            )}
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting || verifying}
          className="mt-1 w-full"
        >
          {isSubmitting || verifying ? (
            <Loader2 className="size-5 animate-spin" aria-hidden />
          ) : (
            <Box aria-hidden />
          )}
          {isSubmitting
            ? copy.form.submitting
            : verifying
              ? copy.form.verifying
              : copy.form.submit}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          {copy.form.hint}
        </p>
      </form>

      {order && (
        <div ref={resultRef} className="scroll-mt-24">
          <TrackedOrderView order={order} onTrackAnother={trackAnother} />
        </div>
      )}
    </div>
  );
}
