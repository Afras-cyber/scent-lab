"use client";

import { Banknote, Landmark } from "lucide-react";
import type { ReactNode } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";

import { checkoutConfig, commerceConfig } from "@/config";
import type { PaymentMethod } from "@/config/schema";
import type { CheckoutDeliveryMethod } from "@/features/checkout/delivery";

import { OptionCard } from "./delivery-options";

const icons = { bank_transfer: Landmark, cod: Banknote } as const;

/**
 * Payment method radio cards, in `commerceConfig.paymentMethods` order,
 * none preselected.
 * Cash on Delivery is disabled with Flash; `children` (bank details and the
 * slip) show under the bank transfer card while it is chosen.
 */
export function PaymentOptions({
  register,
  value,
  deliveryMethod,
  children,
}: {
  register: UseFormRegisterReturn<"paymentMethod">;
  /** Undefined until the customer picks one (nothing is preselected). */
  value: PaymentMethod | undefined;
  deliveryMethod: CheckoutDeliveryMethod;
  children: ReactNode;
}) {
  return (
    <div role="radiogroup" className="flex flex-col gap-3">
      {commerceConfig.paymentMethods.map((method) => {
        const disabled = method === "cod" && deliveryMethod === "flash";
        const checked = value === method;
        return (
          <div key={method} className="flex flex-col gap-4">
            <OptionCard
              icon={icons[method]}
              label={checkoutConfig.paymentOptions[method].label}
              text={checkoutConfig.paymentOptions[method].text}
              note={disabled ? checkoutConfig.codFlashNote : undefined}
              checked={checked}
              disabled={disabled}
              input={
                <input
                  type="radio"
                  value={method}
                  disabled={disabled}
                  {...register}
                  className="peer sr-only"
                />
              }
            />
            {method === "bank_transfer" && checked && (
              <div className="flex flex-col gap-5 px-1">{children}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
