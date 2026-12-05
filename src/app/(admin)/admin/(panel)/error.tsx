"use client";

import { ArrowLeft, RotateCw } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";

const copy = adminConfig.error;

// A panel page failed to render; the menu stays and retry re-fetches it.
export default function AdminError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-4 rounded-[20px] border bg-card p-6 lg:p-8"
    >
      <h1 className="admin-page-title">{copy.heading}</h1>
      <p className="text-muted-foreground">{copy.text}</p>
      {error.digest && (
        <p className="font-mono text-xs text-muted-foreground">
          {error.digest}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="gold" onClick={() => retry()}>
          <RotateCw aria-hidden />
          {copy.retry}
        </Button>
        <Button asChild variant="outline">
          <Link href="/admin">
            <ArrowLeft aria-hidden />
            {copy.back}
          </Link>
        </Button>
      </div>
    </div>
  );
}
