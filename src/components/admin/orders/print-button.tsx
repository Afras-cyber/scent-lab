"use client";

import { Loader2, Printer } from "lucide-react";

import { Button } from "@/components/ui/button";

import { useSlipReady } from "./slip-frame";

/** Prints the page; waits while a packing slip is still being prepared. */
export function PrintButton({
  label,
  waitLabel,
}: {
  label: string;
  /** Shown while the slip isn't ready yet. */
  waitLabel?: string;
}) {
  const ready = useSlipReady();
  return (
    <Button
      type="button"
      variant="gold"
      disabled={!ready}
      onClick={() => window.print()}
    >
      {ready ? (
        <Printer aria-hidden />
      ) : (
        <Loader2 className="animate-spin" aria-hidden />
      )}
      {ready ? label : (waitLabel ?? label)}
    </Button>
  );
}
