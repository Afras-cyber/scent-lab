"use client";

import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import {
  removeCollectionImage,
  uploadCollectionImage,
} from "@/features/collections/admin-actions";
import type { CollectionActionError } from "@/features/collections/schemas";
import { IMAGE_TYPES, isUploadableImage } from "@/lib/image-types";

const copy = adminConfig.collections;

/** The collection's one image: upload, replace, remove. */
export function CollectionImage({
  collectionId,
  image,
}: {
  collectionId: string;
  image: string | null;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<CollectionActionError | null>(null);

  const upload = (file: File) => {
    setError(null);
    if (!isUploadableImage(file)) {
      setError("IMAGE_INVALID");
      return;
    }
    const body = new FormData();
    body.set("collectionId", collectionId);
    body.set("file", file);
    startTransition(async () => {
      const result = await uploadCollectionImage(body).catch(
        () => ({ ok: false, error: "SERVER_ERROR" }) as const,
      );
      if (!result.ok) setError(result.error);
      if (fileInput.current) fileInput.current.value = "";
    });
  };

  const remove = () => {
    if (!window.confirm(copy.image.confirmRemove)) return;
    setError(null);
    startTransition(async () => {
      const result = await removeCollectionImage(collectionId).catch(
        () => ({ ok: false, error: "SERVER_ERROR" }) as const,
      );
      if (!result.ok) setError(result.error);
    });
  };

  return (
    <section className="flex flex-col gap-4 rounded-[20px] border bg-card p-5 lg:p-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-lg font-semibold text-heading">
          {copy.image.title}
        </h2>
        <p className="text-sm text-muted-foreground">{copy.image.hint}</p>
      </div>

      {image ? (
        <Image
          src={image}
          alt=""
          width={640}
          height={640}
          className="aspect-square w-full rounded-2xl bg-muted object-cover"
        />
      ) : (
        <p className="rounded-2xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
          {copy.image.empty}
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {copy.errors[error]}
        </p>
      )}

      <input
        ref={fileInput}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload(file);
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => fileInput.current?.click()}
          className="flex-1"
        >
          {pending ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <ImagePlus aria-hidden />
          )}
          {pending
            ? copy.image.uploading
            : image
              ? copy.image.replace
              : copy.image.upload}
        </Button>
        {image && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={copy.image.remove}
            disabled={pending}
            onClick={remove}
            className="text-destructive hover:bg-destructive/10"
          >
            <Trash2 aria-hidden />
          </Button>
        )}
      </div>
    </section>
  );
}
