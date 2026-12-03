"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import { deleteCollection } from "@/features/collections/admin-actions";

const copy = adminConfig.collections;

export function DeleteCollectionButton({
  collectionId,
}: {
  collectionId: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onClick = async () => {
    if (!window.confirm(copy.delete.confirm)) return;
    setBusy(true);
    setError(null);
    const result = await deleteCollection(collectionId).catch(
      () => ({ ok: false, error: "SERVER_ERROR" }) as const,
    );
    if (result.ok) {
      router.push("/admin/collections");
      return;
    }
    setBusy(false);
    setError(copy.errors[result.error]);
  };

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="ghost"
        disabled={busy}
        onClick={onClick}
        className="self-start text-destructive hover:bg-destructive/10"
      >
        {busy ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : (
          <Trash2 aria-hidden />
        )}
        {copy.delete.button}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
