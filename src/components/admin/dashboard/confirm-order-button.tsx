"use client";

import { Check, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { updateOrderStatus } from "@/features/orders/admin-actions";
import type { OrderActionError } from "@/features/orders/schemas";

const copy = adminConfig.dashboard.attention;

/**
 * Confirms a new order from the dashboard. It takes two taps, so a stray
 * thumb on a phone doesn't confirm an order; the first one arms it for a
 * few seconds. `from: "pending"` makes it fail if someone got there first.
 */
export function ConfirmOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState<OrderActionError | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), 4000);
    return () => window.clearTimeout(timer);
  }, [armed]);

  function onClick() {
    if (!armed) {
      setError(null);
      setArmed(true);
      return;
    }
    setArmed(false);
    startTransition(async () => {
      const result = await updateOrderStatus({
        orderId,
        from: "pending",
        to: "confirmed",
        note: "",
      }).catch(() => ({ ok: false, error: "SERVER_ERROR" }) as const);
      if (!result.ok) {
        setError(result.error);
        // Someone else moved it: show the list as it is now.
        if (result.error === "STATUS_CHANGED") router.refresh();
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        onClick={onClick}
        disabled={pending}
        variant={armed ? "gold" : "default"}
        className="min-w-28 font-display font-semibold"
      >
        {pending ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : armed ? (
          <Check aria-hidden />
        ) : null}
        {armed ? copy.confirmAgain : copy.confirm}
      </Button>
      {error && (
        <p
          role="alert"
          className="max-w-56 text-right text-sm text-destructive"
        >
          {adminConfig.orders.detail.errors[error]}
        </p>
      )}
    </div>
  );
}
