"use client";

// Before any form validates (see the file).
import "@/lib/zod-config";
import { zodResolver } from "@hookform/resolvers/zod";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  Loader2,
  Lock,
  MessageCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  useForm,
  useWatch,
  type DefaultValues,
  type FieldErrors,
} from "react-hook-form";

import { Button } from "@/components/ui/button";
import { checkoutConfig, featuresConfig } from "@/config";
import type { DeliverySettings, DeliveryZone } from "@/features/catalog/types";
import { useCartDrawerStore } from "@/features/cart/drawer-store";
import type { useCart } from "@/features/cart/hooks";
import { useCartStore } from "@/features/cart/store";
import { placeOrder } from "@/features/checkout/actions";
import {
  deliveryFee,
  flashAvailability,
  handlingFee,
} from "@/features/checkout/delivery";
import {
  forgetDetails,
  loadSavedDetails,
  saveDetails,
} from "@/features/checkout/saved-details";
import {
  checkoutFormSchema,
  type CheckoutFormValues,
  type PlaceOrderResult,
} from "@/features/checkout/schemas";
import type { BankDetails } from "@/features/settings/queries";
import { formatLKR } from "@/lib/format";
import { publicEnv } from "@/lib/public-env";
import { TURNSTILE_ACTIONS } from "@/lib/turnstile-core";
import { cn } from "@/lib/utils";
import { fillMessage, waLink } from "@/lib/whatsapp/link";

import { DeliveryOptions } from "./delivery-options";
import { OrderSummaryCard, OrderSummaryCollapsible } from "./order-summary";
import { PaymentOptions } from "./payment-options";
import { SlipUpload } from "./slip-upload";

const copy = checkoutConfig;

// Unset when the feature is off or there are no Cloudflare keys: no widget, and
// the server skips the check.
const turnstileSiteKey = featuresConfig.turnstile
  ? publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  : undefined;

type PlaceOrderFailure = Extract<PlaceOrderResult, { ok: false }>;

// Errors that may be fixed by ordering on WhatsApp instead.
const WHATSAPP_FALLBACK = new Set<PlaceOrderFailure["error"]>([
  "SERVER_ERROR",
  "UNKNOWN_DISTRICT",
  "RATE_LIMITED",
  "BOT_CHECK_FAILED",
]);

const EMPTY_VALUES: DefaultValues<CheckoutFormValues> = {
  name: "",
  phone: "",
  whatsappSame: true,
  whatsapp: "",
  email: "",
  district: "",
  city: "",
  address: "",
  notes: "",
  deliveryMethod: "courier",
  paymentMethod: undefined,
  acceptTerms: false,
};

const inputClass =
  "h-12 w-full rounded-2xl border border-input bg-card px-4 text-[15px] text-heading outline-none placeholder:text-muted-foreground/80 focus-visible:border-gold focus-visible:ring-[3px] focus-visible:ring-ring/30 aria-invalid:border-destructive";

/**
 * The checkout form: contact, delivery address, delivery method, bank
 * transfer with the slip, terms, and Confirm. The order summary sits beside
 * it on desktop and folds above it on phones, where Confirm sticks to the
 * bottom. `create_order` recomputes every total on the server.
 */
export function CheckoutForm({
  zones,
  settings,
  bank,
  cart,
  onPlaced,
}: {
  zones: DeliveryZone[];
  settings: DeliverySettings;
  bank: BankDetails;
  cart: ReturnType<typeof useCart>;
  /** The order is placed and the success page is loading. */
  onPlaced: () => void;
}) {
  const router = useRouter();
  const lines = useCartStore((s) => s.lines);
  const clearCart = useCartStore((s) => s.clear);
  const openCart = useCartDrawerStore((s) => s.setOpen);
  // One key per order attempt: retries and double clicks reuse it, so they
  // return the same order (and overwrite the same slip).
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [error, setError] = useState<PlaceOrderFailure | null>(null);
  const [slip, setSlip] = useState<File | null>(null);
  const [slipError, setSlipError] = useState<string | null>(null);
  const [showNotes, setShowNotes] = useState(false);
  const [saved, setSaved] = useState(() => loadSavedDetails(zones, settings));
  const [remember, setRemember] = useState(saved !== null);
  // Turnstile tokens are single use: reset the widget after every attempt.
  const turnstileRef = useRef<TurnstileInstance>(undefined);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const verifying = Boolean(turnstileSiteKey) && !turnstileToken;
  const id = useId();
  const formId = `${id}-form`;
  const slipId = `${id}-slip`;

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    mode: "onTouched",
    // The form mounts only in the browser, so storage can be read here.
    defaultValues: { ...EMPTY_VALUES, ...saved },
  });
  const {
    register,
    handleSubmit,
    control,
    setValue,
    resetField,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = form;
  const [district, method, paymentMethod, whatsappSame] = useWatch({
    control,
    name: ["district", "deliveryMethod", "paymentMethod", "whatsappSame"],
  });

  const zone = zones.find((z) => z.district === district);
  // The browser's own suggestions (<datalist>), A–Z.
  const districtNames = zones
    .map((z) => z.district)
    .sort((a, b) => a.localeCompare(b));
  const courierFee = deliveryFee({
    method: "courier",
    zone,
    subtotal: cart.freeDeliverySubtotal,
    freeDeliveryThreshold: settings.freeDeliveryThreshold,
  });
  const fee = method === "flash" ? 0 : courierFee;
  const handling = handlingFee({ paymentMethod, settings });
  const total = cart.subtotal + (fee ?? 0) + handling;
  const summary = {
    rows: cart.rows,
    subtotal: cart.subtotal,
    savings: cart.savings,
    method,
    fee,
    handling,
    total,
    highlightId: error?.variantId,
  };

  const missingSlip = () => {
    setSlipError(copy.slip.required);
    document
      .getElementById(`${slipId}-section`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  // Built per submit, not during render: it touches the Turnstile ref.
  const onSubmit = (e: FormEvent<HTMLFormElement>) =>
    handleSubmit(
      async (values, event) => {
        // Typed text is free; only a district from the list can be ordered.
        if (!zones.some((z) => z.district === values.district)) {
          form.setError(
            "district",
            { message: copy.form.district.notInList },
            { shouldFocus: true },
          );
          return;
        }
        if (values.paymentMethod === "bank_transfer" && !slip) {
          missingSlip();
          return;
        }
        setError(null);
        const company = event?.target
          ? new FormData(event.target as HTMLFormElement).get("company")
          : null;
        const body = new FormData();
        body.set(
          "data",
          JSON.stringify({
            ...values,
            idempotencyKey,
            items: lines,
            company: typeof company === "string" ? company : undefined,
            turnstileToken: turnstileToken ?? undefined,
          }),
        );
        if (slip && values.paymentMethod === "bank_transfer") {
          body.set("slip", slip);
        }

        let result: PlaceOrderResult;
        try {
          result = await placeOrder(body);
        } catch {
          result = { ok: false, error: "SERVER_ERROR" };
        }
        setTurnstileToken(null);
        turnstileRef.current?.reset();
        if (result.ok) {
          if (remember) saveDetails(values);
          else forgetDetails();
          onPlaced();
          clearCart();
          router.push(`/order-success/${result.code}`);
          return;
        }
        setError(result);
        if (
          result.error === "SLIP_REQUIRED" ||
          result.error === "SLIP_INVALID"
        ) {
          setSlip(null);
          setSlipError(copy.errors[result.error]);
        }
        // Stock or availability changed: show the live numbers.
        if (result.variantId) void cart.refetch();
        // Staff changed delivery settings: load the new ones.
        if (
          result.error === "DELIVERY_METHOD_UNAVAILABLE" ||
          result.error === "UNKNOWN_DISTRICT"
        ) {
          router.refresh();
        }
      },
      () => {
        if (!slip && getValues("paymentMethod") === "bank_transfer") {
          setSlipError(copy.slip.required);
        }
      },
    )(e);

  const field = (name: keyof CheckoutFormValues) => ({
    id: `${id}-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined,
  });

  const disabled =
    isSubmitting || cart.blocked || verifying || lines.length === 0;
  const confirmLabel = isSubmitting ? (
    <>
      <Loader2 className="size-5 animate-spin" aria-hidden />
      {copy.placing}
    </>
  ) : verifying && !cart.blocked ? (
    <>
      <Loader2 className="size-5 animate-spin" aria-hidden />
      {copy.verifying}
    </>
  ) : (
    <>
      <Lock aria-hidden />
      {fillMessage(copy.confirm, { total: formatLKR(total) })}
    </>
  );

  return (
    <form
      id={formId}
      onSubmit={onSubmit}
      noValidate
      className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10 xl:gap-14"
    >
      <div className="lg:hidden">
        <OrderSummaryCollapsible {...summary} />
      </div>

      <fieldset disabled={isSubmitting} className="flex min-w-0 flex-col gap-5">
        {/* Honeypot: hidden from people and assistive tech. */}
        <input
          name="company"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="absolute -left-[9999px] size-px opacity-0"
        />

        <Section step={1} title={copy.form.contact.title}>
          <p className="-mt-2 text-sm text-muted-foreground">
            {copy.form.contact.text}
          </p>
          {saved && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-muted px-4 py-3 text-sm text-heading">
              {copy.form.remember.filled}
              <button
                type="button"
                onClick={() => {
                  forgetDetails();
                  reset(EMPTY_VALUES);
                  setSaved(null);
                  setRemember(false);
                }}
                className="font-semibold text-gold-ink underline underline-offset-2"
              >
                {copy.form.remember.forget}
              </button>
            </p>
          )}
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
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={copy.form.phone.label}
              name="phone"
              id={id}
              errors={errors}
            >
              <PhoneInput>
                <input
                  {...register("phone")}
                  {...field("phone")}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  placeholder={copy.form.phone.placeholder}
                  className={cn(inputClass, "pl-[4.25rem]")}
                />
              </PhoneInput>
            </Field>
            <Field
              label={copy.form.email.label}
              name="email"
              id={id}
              errors={errors}
            >
              <input
                {...register("email")}
                {...field("email")}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder={copy.form.email.placeholder}
                className={inputClass}
              />
            </Field>
          </div>
          <label className="flex w-fit cursor-pointer items-start gap-3 text-sm text-heading">
            <input
              type="checkbox"
              {...register("whatsappSame")}
              className="mt-0.5 size-[18px] shrink-0 accent-heading"
            />
            {copy.form.whatsappSame}
          </label>
          {!whatsappSame && (
            <Field
              label={copy.form.whatsapp.label}
              name="whatsapp"
              id={id}
              errors={errors}
            >
              <PhoneInput>
                <input
                  {...register("whatsapp")}
                  {...field("whatsapp")}
                  type="tel"
                  inputMode="tel"
                  autoComplete="off"
                  placeholder={copy.form.whatsapp.placeholder}
                  className={cn(inputClass, "pl-[4.25rem]")}
                />
              </PhoneInput>
            </Field>
          )}
        </Section>

        <Section step={2} title={copy.form.address.title}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={copy.form.district.label}
              name="district"
              id={id}
              errors={errors}
            >
              <div className="relative">
                <input
                  list={`${id}-districts`}
                  autoComplete="off"
                  autoCapitalize="words"
                  placeholder={copy.form.district.placeholder}
                  {...register("district", {
                    onChange: (e: { target: { value: string } }) => {
                      // "colombo " → "Colombo", so the fee shows at once.
                      const typed = e.target.value.trim().toLowerCase();
                      const next = zones.find(
                        (z) => z.district.toLowerCase() === typed,
                      );
                      if (next && next.district !== e.target.value) {
                        setValue("district", next.district, {
                          shouldValidate: true,
                        });
                      }
                      // A Flash choice can't follow the customer to a
                      // district without Flash.
                      if (flashAvailability(settings, next) !== true) {
                        setValue("deliveryMethod", "courier");
                      }
                    },
                  })}
                  {...field("district")}
                  className={cn(
                    inputClass,
                    // Chrome's own list button stays clickable under the
                    // chevron, but invisible.
                    "pr-10 [&::-webkit-calendar-picker-indicator]:opacity-0",
                  )}
                />
                <datalist id={`${id}-districts`}>
                  {districtNames.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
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
            label={copy.form.street.label}
            name="address"
            id={id}
            errors={errors}
          >
            <input
              {...register("address")}
              {...field("address")}
              autoComplete="street-address"
              placeholder={copy.form.street.placeholder}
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
        </Section>

        <Section step={3} title={copy.form.delivery.title}>
          <DeliveryOptions
            register={register("deliveryMethod", {
              // Nobody collects the cash on a Flash order.
              onChange: (e: { target: { value: string } }) => {
                if (e.target.value === "flash" && paymentMethod === "cod") {
                  resetField("paymentMethod");
                }
              },
            })}
            value={method}
            zone={zone}
            district={district}
            settings={settings}
            courierFee={courierFee}
          />
        </Section>

        <Section
          step={4}
          title={copy.form.payment.title}
          id={`${slipId}-section`}
        >
          <PaymentOptions
            register={register("paymentMethod")}
            value={paymentMethod}
            deliveryMethod={method}
            codHandlingFee={settings.codHandlingFee}
          >
            <BankDetailsList bank={bank} />
            <SlipUpload
              id={slipId}
              file={slip}
              onChange={(file) => {
                setSlip(file);
                if (file) setSlipError(null);
              }}
              error={slipError}
              onError={setSlipError}
              disabled={isSubmitting}
            />
            <p className="text-xs text-muted-foreground">{copy.bank.note}</p>
          </PaymentOptions>
          {errors.paymentMethod?.message && (
            <p
              id={`${id}-paymentMethod-error`}
              className="px-1 text-xs text-destructive"
            >
              {errors.paymentMethod.message}
            </p>
          )}
        </Section>

        <label className="flex cursor-pointer items-start gap-3 px-1 text-sm text-heading">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="mt-0.5 size-[18px] shrink-0 accent-heading"
          />
          <span>{copy.form.remember.label}</span>
        </label>

        <div className="flex flex-col gap-1.5 px-1">
          <label className="flex cursor-pointer items-start gap-3 text-sm text-heading">
            <input
              type="checkbox"
              {...register("acceptTerms")}
              {...field("acceptTerms")}
              className="mt-0.5 size-[18px] shrink-0 accent-heading"
            />
            <span>
              {copy.form.terms.text}{" "}
              <a
                href={copy.form.terms.terms.href}
                target="_blank"
                className="font-semibold underline underline-offset-2 hover:text-gold-ink"
              >
                {copy.form.terms.terms.label}
              </a>{" "}
              {copy.form.terms.and}{" "}
              <a
                href={copy.form.terms.privacy.href}
                target="_blank"
                className="font-semibold underline underline-offset-2 hover:text-gold-ink"
              >
                {copy.form.terms.privacy.label}
              </a>
            </span>
          </label>
          {errors.acceptTerms?.message && (
            <p
              id={`${id}-acceptTerms-error`}
              className="pl-[30px] text-xs text-destructive"
            >
              {errors.acceptTerms.message}
            </p>
          )}
        </div>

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

        <div className="hidden flex-col gap-3 lg:flex">
          {error && <SubmitError error={error} />}
          <div className="flex items-center justify-between gap-4">
            <BackToCart onClick={() => openCart(true)} />
            <Button
              type="submit"
              size="lg"
              disabled={disabled}
              className="h-14 px-8 text-base"
            >
              {confirmLabel}
            </Button>
          </div>
        </div>
        <p className="text-center text-xs text-muted-foreground lg:text-right">
          {copy.footnote}
        </p>
        <div className="lg:hidden">
          <BackToCart onClick={() => openCart(true)} />
        </div>
      </fieldset>

      <aside className="hidden lg:sticky lg:top-28 lg:block">
        <OrderSummaryCard {...summary} />
      </aside>

      {/* Phones: Confirm stays above the bottom nav. */}
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 flex flex-col gap-2 border-t bg-card px-5 py-3 shadow-[0_-4px_16px_rgb(0_0_0/0.06)] lg:hidden">
        {error && <SubmitError error={error} />}
        <Button
          type="submit"
          form={formId}
          size="lg"
          disabled={disabled}
          className="h-13 w-full text-base"
        >
          {confirmLabel}
        </Button>
      </div>
    </form>
  );
}

function Section({
  step,
  title,
  id,
  children,
}: {
  step: number;
  title: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="flex scroll-mt-28 flex-col gap-4 rounded-[20px] bg-card p-5 shadow-sm sm:p-7"
    >
      <h2 className="flex items-center gap-3 font-serif text-xl text-heading sm:text-[22px]">
        <span
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-deep font-sans text-xs font-semibold text-gold"
          aria-hidden
        >
          {step}
        </span>
        {title}
      </h2>
      {children}
    </section>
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
  errors: FieldErrors<CheckoutFormValues>;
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

/** Sri Lankan numbers only: a fixed +94 chip inside the input. */
function PhoneInput({ children }: { children: ReactNode }) {
  return (
    <div className="relative">
      <span
        className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 rounded-xl bg-muted px-2.5 py-1.5 text-sm font-semibold text-heading"
        aria-hidden
      >
        +94
      </span>
      {children}
    </div>
  );
}

function BankDetailsList({ bank }: { bank: BankDetails }) {
  const [copied, setCopied] = useState(false);
  const rows = [
    [copy.bank.bankName, bank.bankName],
    [copy.bank.accountName, bank.accountName],
    [copy.bank.branch, bank.branch],
  ] as const;

  return (
    <dl className="grid gap-x-6 gap-y-3 rounded-2xl bg-muted px-4 py-4 text-sm sm:grid-cols-2">
      <div className="flex flex-col gap-0.5 sm:col-span-2">
        <dt className="text-xs text-muted-foreground">
          {copy.bank.accountNumber}
        </dt>
        <dd className="flex items-center gap-3">
          <span className="text-lg font-bold tracking-wide text-heading tabular-nums">
            {bank.accountNumber}
          </span>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard
                ?.writeText(bank.accountNumber)
                .then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                })
                .catch(() => {});
            }}
            className="inline-flex items-center gap-1 rounded-full border border-input bg-card px-2.5 py-1 text-xs font-medium text-heading transition-colors hover:border-heading/40"
          >
            {copied ? (
              <Check className="size-3.5 text-whatsapp" aria-hidden />
            ) : (
              <Copy className="size-3.5" aria-hidden />
            )}
            <span aria-live="polite">
              {copied ? copy.bank.copied : copy.bank.copy}
            </span>
          </button>
        </dd>
      </div>
      {rows.map(([label, value]) => (
        <div key={label} className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="font-semibold text-heading">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function BackToCart({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-heading"
    >
      <ArrowLeft className="size-4" aria-hidden />
      {copy.backToCart}
    </button>
  );
}

function SubmitError({ error }: { error: PlaceOrderFailure }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-1 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
    >
      {copy.errors[error.error]}
      {WHATSAPP_FALLBACK.has(error.error) && (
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
  );
}
