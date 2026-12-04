"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { updateOrderStatus } from "@/features/orders/admin-actions";
import {
  updateStatusSchema,
  type OrderActionError,
  type UpdateStatusInput,
} from "@/features/orders/schemas";
import { nextStatuses, type OrderStatus } from "@/features/orders/status";
import { cn } from "@/lib/utils";

import { inputClass, labelClass } from "@/components/admin/form-styles";

const copy = adminConfig.orders;

/**
 * Moves the order on. Remounted (keyed by status) after every change, so it
 * always starts from the status on screen.
 */
export function OrderStatusForm({
  orderId,
  status,
}: {
  orderId: string;
  status: OrderStatus;
}) {
  const id = useId();
  const router = useRouter();
  const [error, setError] = useState<OrderActionError | null>(null);
  const options = nextStatuses(status);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<UpdateStatusInput>({
    resolver: zodResolver(updateStatusSchema),
    defaultValues: {
      orderId,
      from: status,
      to: options[0],
      note: "",
    },
  });
  const to = useWatch({ control, name: "to" });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    let result;
    try {
      result = await updateOrderStatus(values);
    } catch {
      result = { ok: false as const, error: "SERVER_ERROR" as const };
    }
    if (!result.ok) {
      setError(result.error);
      // Show what the order looks like now.
      if (result.error === "STATUS_CHANGED") router.refresh();
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-to`} className={labelClass}>
          {copy.detail.status.to}
        </label>
        <select
          id={`${id}-to`}
          {...register("to")}
          aria-invalid={errors.to ? true : undefined}
          className={inputClass}
        >
          {options.map((s) => (
            <option key={s} value={s}>
              {copy.statuses[s]}
            </option>
          ))}
        </select>
        {errors.to && (
          <p className="text-xs text-destructive">{errors.to.message}</p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-note`} className={labelClass}>
          {copy.detail.status.note}
        </label>
        <textarea
          id={`${id}-note`}
          rows={2}
          maxLength={300}
          placeholder={copy.detail.status.notePlaceholder}
          {...register("note")}
          aria-invalid={errors.note ? true : undefined}
          className={cn(inputClass, "h-auto resize-none py-3")}
        />
        {errors.note && (
          <p className="text-xs text-destructive">{errors.note.message}</p>
        )}
      </div>
      {to === "cancelled" && (
        <p className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {copy.detail.status.cancelWarning}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {copy.detail.errors[error]}
        </p>
      )}
      <Button
        type="submit"
        variant={to === "cancelled" ? "destructive" : "default"}
        disabled={isSubmitting}
      >
        {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
        {copy.detail.status.submit}
      </Button>
    </form>
  );
}
