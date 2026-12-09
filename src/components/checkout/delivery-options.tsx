"use client";

import { Store, Truck, Zap, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";

import { checkoutConfig, commerceConfig } from "@/config";
import type { DeliverySettings, DeliveryZone } from "@/features/catalog/types";
import {
  flashAvailability,
  type CheckoutDeliveryMethod,
} from "@/features/checkout/delivery";
import { formatLKR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = checkoutConfig.deliveryOptions;

/**
 * Delivery method radio cards, in `commerceConfig.deliveryMethods` order.
 * Flash is hidden while staff have it off and disabled in districts without
 * it; store pickup is always "Coming soon".
 */
export function DeliveryOptions({
  register,
  value,
  zone,
  district,
  settings,
  courierFee,
}: {
  register: UseFormRegisterReturn<"deliveryMethod">;
  value: CheckoutDeliveryMethod;
  zone: DeliveryZone | undefined;
  district: string;
  settings: DeliverySettings;
  /** Courier fee for the chosen district; `null` before one is chosen. */
  courierFee: number | null;
}) {
  const flash = flashAvailability(settings, zone);

  return (
    <div role="radiogroup" className="flex flex-col gap-3">
      {commerceConfig.deliveryMethods.map((method) => {
        if (method === "courier") {
          return (
            <OptionCard
              key={method}
              icon={Truck}
              label={copy.courier.label}
              text={
                zone
                  ? fillMessage(copy.courier.text, { days: zone.estimatedDays })
                  : copy.courier.textNoDistrict
              }
              checked={value === "courier"}
              aside={
                courierFee === null ? null : courierFee === 0 ? (
                  <span className="text-sm font-bold text-whatsapp">
                    {checkoutConfig.summary.free}
                  </span>
                ) : (
                  <span className="text-sm font-semibold text-heading">
                    {formatLKR(courierFee)}
                  </span>
                )
              }
              input={
                <input
                  type="radio"
                  value="courier"
                  {...register}
                  className="peer sr-only"
                />
              }
            />
          );
        }
        if (method === "flash") {
          if (!settings.flash.enabled) return null;
          return (
            <OptionCard
              key={method}
              icon={Zap}
              label={copy.flash.label}
              badge={copy.flash.badge}
              text={fillMessage(copy.flash.text, {
                hours: settings.flash.hours,
                pickupArea: settings.flash.pickupArea,
              })}
              note={
                flash === false
                  ? fillMessage(copy.flash.unavailable, { district })
                  : flash === null
                    ? copy.flash.pickDistrict
                    : undefined
              }
              noteWarn={flash === false}
              checked={value === "flash"}
              disabled={flash !== true}
              aside={
                flash === true ? (
                  <span className="text-xs text-muted-foreground sm:block sm:max-w-24 sm:text-right">
                    {copy.flash.fee}
                  </span>
                ) : null
              }
              input={
                <input
                  type="radio"
                  value="flash"
                  disabled={flash !== true}
                  {...register}
                  className="peer sr-only"
                />
              }
            />
          );
        }
        return (
          <OptionCard
            key={method}
            icon={Store}
            label={copy.pickup.label}
            badge={copy.pickup.badge}
            text={copy.pickup.text}
            checked={false}
            disabled
            input={
              <input
                type="radio"
                name="deliveryMethodPickup"
                disabled
                className="peer sr-only"
              />
            }
          />
        );
      })}
    </div>
  );
}

export function OptionCard({
  icon: Icon,
  label,
  badge,
  text,
  note,
  noteWarn = false,
  checked,
  disabled = false,
  aside,
  input,
}: {
  icon: LucideIcon;
  label: string;
  badge?: string;
  text: string;
  /** Why the option can't be picked, or an extra charge. */
  note?: string;
  /** `note` says it isn't available (not just "pick a district first"). */
  noteWarn?: boolean;
  checked: boolean;
  disabled?: boolean;
  aside?: ReactNode;
  input: ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex items-center gap-3.5 rounded-2xl border bg-card px-4 py-3.5 transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50 sm:gap-4",
        checked
          ? "border-2 border-heading px-[15px] py-[13px]"
          : "border-input",
        disabled
          ? "cursor-not-allowed bg-muted/50"
          : !checked && "cursor-pointer hover:border-heading/40",
      )}
    >
      {input}
      <span
        className={cn(
          "flex size-[22px] shrink-0 items-center justify-center rounded-full border-2",
          checked ? "border-heading" : "border-input",
          disabled && "opacity-50",
        )}
        aria-hidden
      >
        {checked && <span className="size-2.5 rounded-full bg-heading" />}
      </span>
      <span
        className={cn(
          "hidden size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-heading sm:flex",
          disabled && "opacity-50",
        )}
        aria-hidden
      >
        <Icon className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "text-[15px] font-semibold text-heading",
              disabled && "opacity-60",
            )}
          >
            {label}
          </span>
          {badge && (
            <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-gold-ink uppercase">
              {badge}
            </span>
          )}
        </span>
        <span
          className={cn(
            "text-xs leading-relaxed text-muted-foreground",
            disabled && "opacity-70",
          )}
        >
          {text}
        </span>
        {note && (
          <span
            className={cn(
              "text-xs font-medium",
              noteWarn ? "text-destructive/90" : "text-gold-ink",
            )}
          >
            {note}
          </span>
        )}
        {/* Phones: under the text, so the description keeps its width. */}
        {aside && <span className="mt-0.5 sm:hidden">{aside}</span>}
      </span>
      {aside && <span className="hidden shrink-0 sm:block">{aside}</span>}
    </label>
  );
}
