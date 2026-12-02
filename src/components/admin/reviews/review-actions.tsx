"use client";

import { Check, EyeOff, Loader2, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { deleteReview, moderateReview } from "@/features/reviews/admin-actions";
import type {
  ReviewActionResult,
  ReviewStatus,
} from "@/features/reviews/schemas";

const copy = adminConfig.reviews;

type Action = "approved" | "rejected" | "delete";

/** Publish / hide (and delete for admins). The list refreshes on success. */
export function ReviewActions({
  id,
  status,
  canDelete,
}: {
  id: string;
  status: ReviewStatus;
  canDelete: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = (action: Action) => {
    if (action === "delete" && !window.confirm(copy.confirmDelete)) return;
    setError(null);
    setRunning(action);
    startTransition(async () => {
      let result: ReviewActionResult;
      try {
        result =
          action === "delete"
            ? await deleteReview(id)
            : await moderateReview({ id, status: action });
      } catch {
        result = { ok: false, error: "SERVER_ERROR" };
      }
      if (!result.ok) setError(copy.errors[result.error]);
      setRunning(null);
    });
  };

  const icon = (action: Action, Icon: typeof Check) =>
    pending && running === action ? (
      <Loader2 className="animate-spin" aria-hidden />
    ) : (
      <Icon aria-hidden />
    );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {status !== "approved" && (
          <Button
            type="button"
            variant="gold"
            size="sm"
            disabled={pending}
            onClick={() => run("approved")}
          >
            {icon("approved", Check)}
            {copy.approve}
          </Button>
        )}
        {status !== "rejected" && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => run("rejected")}
          >
            {icon("rejected", EyeOff)}
            {status === "approved" ? copy.unpublish : copy.reject}
          </Button>
        )}
        {canDelete && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => run("delete")}
            className="text-destructive hover:bg-destructive/10"
          >
            {icon("delete", Trash2)}
            {copy.delete}
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
