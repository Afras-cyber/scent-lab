"use client";

import { CheckCircle2, Loader2 } from "lucide-react";

import { SaveBar } from "@/components/admin/save-bar";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import type { SettingsActionError } from "@/features/settings/schemas";

const copy = adminConfig.settings;

/**
 * Error, saved / unsaved state, last change and the save button. The last
 * child of the settings card; it sticks to the bottom while the card scrolls.
 */
export function SettingsFooter({
  error,
  saved,
  dirty,
  submitting,
  change,
  label,
}: {
  error: SettingsActionError | null;
  saved: boolean;
  dirty: boolean;
  submitting: boolean;
  /** "Last changed …", shown while nothing is pending. */
  change: string;
  label: string;
}) {
  return (
    <SaveBar variant="card">
      {error && (
        <p
          role="alert"
          className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {copy.errors[error]}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {saved && !dirty ? (
          <p
            role="status"
            className="flex items-center gap-2 text-sm font-medium text-whatsapp"
          >
            <CheckCircle2 className="size-4" aria-hidden />
            {copy.saved}
          </p>
        ) : (
          <span className="text-sm text-muted-foreground">
            {dirty ? copy.unsaved : change}
          </span>
        )}
        <Button type="submit" variant="gold" disabled={submitting}>
          {submitting && <Loader2 className="animate-spin" aria-hidden />}
          {submitting ? copy.saving : label}
        </Button>
      </div>
    </SaveBar>
  );
}
