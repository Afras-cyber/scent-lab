"use client";

import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import {
  Banknote,
  ChevronDown,
  Landmark,
  Loader2,
  Lock,
  MessageCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { UseFormReturn } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  checkoutConfig,
  commerceConfig,
  featuresConfig,
  type PaymentMethod,
} from "@/config";
import { useCartStore } from "@/features/cart/store";
import type { CheckoutSettings } from "@/features/cart/types";
import { placeOrder } from "@/features/checkout/actions";
import type {
  CheckoutFormValues,
  PlaceOrderResult,
} from "@/features/checkout/schemas";
import { formatLKR } from "@/lib/format";
import { publicEnv } from "@/lib/public-env";
import { TURNSTILE_ACTIONS } from "@/lib/turnstile-core";
import { cn } from "@/lib/utils";
import { fillMessage, waLink } from "@/lib/whatsapp/link";

const copy = checkoutConfig;

const paymentIcons = { cod: Banknote, bank_transfer: Landmark } as const;

// Unset when the feature is off or there are no Cloudflare keys: no widget, and
// the server skips the check.
const turnstileSiteKey = featuresConfig.turnstile
  ? publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  : undefined;

export type PlaceOrderFailure = Extract<PlaceOrderResult, { ok: false }>;

const inputClass =
  "h-12 w-full rounded-2xl border border-input bg-card px-4 text-[15px] text-heading outline-none placeholder:text-muted-foreground/80 focus-visible:border-gold focus-visible:ring-[3px] focus-visible:ring-ring/30 aria-invalid:border-destructive";

/**
 * Quick checkout (Figma "Cart drawer — quick checkout"): delivery details,
 * payment method, totals and Place Order. The form state lives in the parent
 * (`form`), so typed details survive closing and reopening the drawer.
 * `children` is the cart lines, shown above the form in the same scroll area.
 */
export function CheckoutForm({
  form,
  settings,
  subtotal,
  blocked,
  onPlaced,
  onFailed,
  children,
}: {
  form: UseFormReturn<CheckoutFormValues>;
  settings: CheckoutSettings;
  subtotal: number;
  /** A cart line needs attention (or is still loading): no ordering yet. */
  blocked: boolean;
  onPlaced: () => void;
  onFailed: (failure: PlaceOrderFailure) => void;
  children: ReactNode;
}) {
  const router = useRouter();
  const lines = useCartStore((s) => s.lines);
  const clearCart = useCartStore((s) => s.clear);
  // One key per order attempt: retries and double clicks reuse it, so they
  // return the same order. A fresh key after each placed order.
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    crypto.randomUUID(),
  );
  const [error, setError] = useState<PlaceOrderFailure | null>(null);
  const [showNotes, setShowNotes] = useState(false);
  // Turnstile tokens are single use: reset the widget after every attempt.
  const turnstileRef = useRef<TurnstileInstance>(undefined);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const verifying = Boolean(turnstileSiteKey) && !turnstileToken;
  const id = useId();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = form;
  const district = watch("district");
  const paymentMethod = watch("paymentMethod");

  const zone = settings.zones.find((z) => z.district === district);
  const freeDelivery =
    settings.freeDeliveryThreshold !== null &&
    subtotal >= settings.freeDeliveryThreshold;
  const fee = zone ? (freeDelivery ? 0 : zone.fee) : null;
  const total = subtotal + (fee ?? 0);

  // Built per submit, not during render: it touches the Turnstile ref.
  const onSubmit = (e: FormEvent<HTMLFormElement>) =>
    handleSubmit(async (values, event) => {
      setError(null);
      const company = event?.target
        ? new FormData(event.target as HTMLFormElement).get("company")
        : null;
      let result: PlaceOrderResult;
      try {
        result = await placeOrder({
          ...values,
          idempotencyKey,
          items: lines,
          company: typeof company === "string" ? company : undefined,
          turnstileToken: turnstileToken ?? undefined,
        });
      } catch {
        result = { ok: false, error: "SERVER_ERROR" };
      }
      setTurnstileToken(null);
      turnstileRef.current?.reset();
      if (result.ok) {
        clearCart();
        setIdempotencyKey(crypto.randomUUID());
        form.reset();
        onPlaced();
        router.push(`/order-success/${result.code}`);
        return;
      }
      setError(result);
      onFailed(result);
    })(e);

  const field = (name: keyof CheckoutFormValues) => ({
    id: `${id}-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined,
  });

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {children}

        <fieldset
          disabled={isSubmitting}
          className="flex flex-col gap-4 bg-muted px-5 pt-6 pb-7 sm:px-6"
        >
          <legend className="float-left mb-1 w-full text-base font-bold text-heading">
            {copy.form.title}
          </legend>

          {/* Honeypot: hidden from people and assistive tech. */}
          <input
            name="company"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            className="absolute -left-[9999px] size-px opacity-0"
          />

          <Field
            label={copy.form.name.label}
            name="name"
            id={id}
            errors={errors}
          >
            <input
              {...register("name")}
              {...field("name")}
              autoComplete="name"
              placeholder={copy.form.name.placeholder}
              className={inputClass}
            />
          </Field>

          <Field
            label={copy.form.phone.label}
            name="phone"
            id={id}
            errors={errors}
          >
            <input
              {...register("phone")}
              {...field("phone")}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder={copy.form.phone.placeholder}
              className={inputClass}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field
              label={copy.form.district.label}
              name="district"
              id={id}
              errors={errors}
            >
              <div className="relative">
                <select
                  {...register("district")}
                  {...field("district")}
                  className={cn(
                    inputClass,
                    "appearance-none pr-10",
                    !district && "text-muted-foreground/80",
                  )}
                >
                  <option value="" disabled>
                    {copy.form.district.placeholder}
                  </option>
                  {settings.zones.map((z) => (
                    <option key={z.district} value={z.district}>
                      {z.district}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
              </div>
            </Field>
            <Field
              label={copy.form.city.label}
              name="city"
              id={id}
              errors={errors}
            >
              <input
                {...register("city")}
                {...field("city")}
                autoComplete="address-level2"
                placeholder={copy.form.city.placeholder}
                className={inputClass}
              />
            </Field>
          </div>

          <Field
            label={copy.form.address.label}
            name="address"
            id={id}
            errors={errors}
          >
            <input
              {...register("address")}
              {...field("address")}
              autoComplete="street-address"
              placeholder={copy.form.address.placeholder}
              className={inputClass}
            />
          </Field>

          {showNotes ? (
            <Field
              label={copy.form.notes.label}
              name="notes"
              id={id}
              errors={errors}
            >
              <textarea
                {...register("notes")}
                {...field("notes")}
                rows={2}
                placeholder={copy.form.notes.placeholder}
                className={cn(inputClass, "h-auto resize-none py-3")}
              />
            </Field>
          ) : (
            <button
              type="button"
              onClick={() => setShowNotes(true)}
              className="-mt-1 w-fit text-sm font-medium text-gold-ink underline-offset-2 hover:underline"
            >
              + {copy.form.notes.label}
            </button>
          )}

          <div
            role="radiogroup"
            aria-labelledby={`${id}-payment`}
            className="flex flex-col gap-3"
          >
            <p
              id={`${id}-payment`}
              className="text-sm font-semibold text-heading"
            >
              {copy.form.payment}
            </p>
            {commerceConfig.paymentMethods.map((method) => (
              <PaymentOption
                key={method}
                method={method}
                checked={paymentMethod === method}
                input={
                  <input
                    type="radio"
                    value={method}
                    {...register("paymentMethod")}
                    className="peer sr-only"
                  />
                }
              />
            ))}
          </div>
        </fieldset>
      </div>

      <div className="flex flex-col gap-2 border-t bg-card px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6">
        <dl className="flex flex-col gap-1.5 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <dt>{copy.summary.subtotal}</dt>
            <dd className="font-semibold text-heading">
              {formatLKR(subtotal)}
            </dd>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <dt>{copy.summary.delivery}</dt>
            <dd
              className={cn(
                "font-semibold",
                fee === 0 ? "text-whatsapp" : "text-heading",
                fee === null &&
                  !freeDelivery &&
                  "font-normal text-muted-foreground",
              )}
            >
              {fee === 0 || (fee === null && freeDelivery)
                ? copy.summary.free
                : fee === null
                  ? copy.summary.deliveryPending
                  : formatLKR(fee)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between pt-1">
            <dt className="text-base font-bold text-heading">
              {copy.summary.total}
            </dt>
            <dd className="text-2xl font-bold text-heading">
              {formatLKR(total)}
            </dd>
          </div>
        </dl>

        {turnstileSiteKey && (
          // Invisible unless Cloudflare wants the visitor to click a checkbox.
          <Turnstile
            ref={turnstileRef}
            siteKey={turnstileSiteKey}
            options={{
              action: TURNSTILE_ACTIONS.checkout,
              appearance: "interaction-only",
              size: "flexible",
            }}
            onSuccess={(token) => {
              setTurnstileToken(token);
              setError((e) => (e?.error === "BOT_CHECK_FAILED" ? null : e));
            }}
            onExpire={() => setTurnstileToken(null)}
            onError={() => {
              setTurnstileToken(null);
              setError({ ok: false, error: "BOT_CHECK_FAILED" });
            }}
          />
        )}

        {error && (
          <div
            role="alert"
            className="flex flex-col gap-1 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {copy.errors[error.error]}
            {(error.error === "SERVER_ERROR" ||
              error.error === "UNKNOWN_DISTRICT" ||
              error.error === "RATE_LIMITED" ||
              error.error === "BOT_CHECK_FAILED") && (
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
          disabled={isSubmitting || blocked || verifying || lines.length === 0}
          className="mt-1 h-14 w-full text-base"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-5 animate-spin" aria-hidden />
              {copy.placing}
            </>
          ) : verifying && !blocked ? (
            <>
              <Loader2 className="size-5 animate-spin" aria-hidden />
              {copy.verifying}
            </>
          ) : (
            <>
              <Lock aria-hidden />
              {fillMessage(copy.placeOrder, {
                method: copy.paymentOptions[paymentMethod].label,
              })}
            </>
          )}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          {copy.footnote}
        </p>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  id,
  errors,
  children,
}: {
  label: string;
  name: keyof CheckoutFormValues;
  id: string;
  errors: UseFormReturn<CheckoutFormValues>["formState"]["errors"];
  children: ReactNode;
}) {
  const message = errors[name]?.message;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label
        htmlFor={`${id}-${name}`}
        className="text-sm font-semibold text-heading"
      >
        {label}
      </label>
      {children}
      {message && (
        <p id={`${id}-${name}-error`} className="text-xs text-destructive">
          {message}
        </p>
      )}
    </div>
  );
}

function PaymentOption({
  method,
  checked,
  input,
}: {
  method: PaymentMethod;
  checked: boolean;
  input: ReactNode;
}) {
  const Icon = paymentIcons[method];
  const option = copy.paymentOptions[method];
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-4 rounded-2xl border bg-card px-4 py-3.5 transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
        checked
          ? "border-2 border-heading px-[15px] py-[13px]"
          : "border-input hover:border-heading/40",
      )}
    >
      {input}
      <span
        className={cn(
          "flex size-[22px] shrink-0 items-center justify-center rounded-full border-2",
          checked ? "border-heading" : "border-input",
        )}
        aria-hidden
      >
        {checked && <span className="size-2.5 rounded-full bg-heading" />}
      </span>
      <Icon className="size-5 shrink-0 text-heading" aria-hidden />
      <span className="flex flex-col">
        <span className="text-[15px] font-semibold text-heading">
          {option.label}
        </span>
        <span className="text-xs text-muted-foreground">{option.text}</span>
      </span>
    </label>
  );
}
