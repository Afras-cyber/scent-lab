"use client";

import { Loader2, LockOpen } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { unlockStaff } from "@/features/staff/admin-actions";
import type { StaffActionError } from "@/features/staff/schemas";

const copy = adminConfig.staff;

export function UnlockButton({ staffId }: { staffId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<StaffActionError | null>(null);

  const onClick = () => {
    setError(null);
    startTransition(async () => {
      const result = await unlockStaff(staffId).catch(
        () => ({ ok: false, error: "SERVER_ERROR" }) as const,
      );
      if (!result.ok) setError(result.error);
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={onClick}
        className="self-start"
      >
        {pending ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : (
          <LockOpen aria-hidden />
        )}
        {copy.signIn.unlock}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {copy.errors[error]}
        </p>
      )}
    </div>
  );
}
