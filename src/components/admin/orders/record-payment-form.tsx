"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { adminConfig, type PaymentMethod } from "@/config";
import { paymentMethodSchema } from "@/config/schema";
import { recordPayment } from "@/features/orders/admin-actions";
import {
  recordPaymentSchema,
  type OrderActionError,
  type RecordPaymentInput,
} from "@/features/orders/schemas";
import { cn } from "@/lib/utils";

import { inputClass, labelClass } from "@/components/admin/form-styles";

const copy = adminConfig.orders;

/**
 * Records money received, the balance due by default. Remounted (keyed by
 * the balance) after every payment.
 */
export function RecordPaymentForm({
  orderId,
  balance,
  method,
}: {
  orderId: string;
  balance: number;
  method: PaymentMethod;
}) {
  const id = useId();
  const [error, setError] = useState<OrderActionError | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RecordPaymentInput>({
    resolver: zodResolver(recordPaymentSchema),
    defaultValues: { orderId, amount: balance, method, reference: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    let result;
    try {
      result = await recordPayment(values);
    } catch {
      result = { ok: false as const, error: "SERVER_ERROR" as const };
    }
    if (!result.ok) setError(result.error);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-amount`} className={labelClass}>
            {copy.detail.payment.amount}
          </label>
          <input
            id={`${id}-amount`}
            type="number"
            inputMode="numeric"
            min={1}
            max={balance}
            step={1}
            {...register("amount", { valueAsNumber: true })}
            aria-invalid={errors.amount ? true : undefined}
            className={cn(inputClass, "tabular-nums")}
          />
          {errors.amount && (
            <p className="text-xs text-destructive">{errors.amount.message}</p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-method`} className={labelClass}>
            {copy.detail.payment.method}
          </label>
          <select
            id={`${id}-method`}
            {...register("method")}
            className={inputClass}
          >
            {paymentMethodSchema.options.map((m) => (
              <option key={m} value={m}>
                {copy.paymentMethods[m]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-reference`} className={labelClass}>
          {copy.detail.payment.reference}
        </label>
        <input
          id={`${id}-reference`}
          maxLength={100}
          placeholder={copy.detail.payment.referencePlaceholder}
          {...register("reference")}
          aria-invalid={errors.reference ? true : undefined}
          className={inputClass}
        />
        {errors.reference && (
          <p className="text-xs text-destructive">{errors.reference.message}</p>
        )}
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {copy.detail.errors[error]}
        </p>
      )}
      <Button type="submit" variant="gold" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
        {copy.detail.payment.submit}
      </Button>
    </form>
  );
}
