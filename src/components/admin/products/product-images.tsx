"use client";

import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import { useRef, useState, useTransition } from "react";

import { inputClass } from "@/components/admin/form-styles";
import { Button } from "@/components/ui/button";
import { adminConfig } from "@/config";
import type { AdminProductImage } from "@/features/products/admin-queries";
import {
  deleteProductImage,
  moveProductImage,
  updateProductImageAlt,
  uploadProductImage,
} from "@/features/products/admin-actions";
import {
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  MAX_IMAGES,
  type ProductActionError,
  type ProductActionResult,
} from "@/features/products/schemas";
import { cn } from "@/lib/utils";

const copy = adminConfig.products;

/** Photos of a saved product: upload, reorder, describe, delete. */
export function ProductImages({
  productId,
  images,
}: {
  productId: string;
  images: AdminProductImage[];
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<ProductActionError | null>(null);

  const run = (action: () => Promise<ProductActionResult>) => {
    setError(null);
    startTransition(async () => {
      const result = await action().catch(
        () => ({ ok: false, error: "SERVER_ERROR" }) as const,
      );
      if (!result.ok) setError(result.error);
    });
  };

  // One request per file: each may be up to 5 MB.
  const upload = async (files: FileList) => {
    setError(null);
    setUploading(true);
    const room = MAX_IMAGES - images.length;
    for (const file of [...files].slice(0, Math.max(0, room))) {
      if (
        file.size > MAX_IMAGE_BYTES ||
        !IMAGE_TYPES.includes(file.type as (typeof IMAGE_TYPES)[number])
      ) {
        setError("IMAGE_INVALID");
        continue;
      }
      const body = new FormData();
      body.set("productId", productId);
      body.set("file", file);
      const result = await uploadProductImage(body).catch(
        () => ({ ok: false, error: "SERVER_ERROR" }) as const,
      );
      if (!result.ok) setError(result.error);
    }
    if (files.length > room) setError("IMAGE_LIMIT");
    setUploading(false);
    if (fileInput.current) fileInput.current.value = "";
  };

  return (
    <section className="flex flex-col gap-4 rounded-[20px] border bg-card p-5 lg:p-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-lg font-semibold text-heading">
          {copy.images.title}
        </h2>
        <p className="text-sm text-muted-foreground">{copy.images.hint}</p>
      </div>

      {images.length === 0 ? (
        <p className="rounded-2xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
          {copy.images.empty}
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {images.map((image, i) => (
            <li
              key={image.id}
              className={cn(
                "flex gap-3 rounded-2xl border p-3",
                i === 0 && "border-gold/60",
              )}
            >
              <Image
                src={image.url}
                alt={image.alt}
                width={96}
                height={96}
                className="size-24 shrink-0 rounded-xl bg-muted object-cover"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <label className="sr-only" htmlFor={`alt-${image.id}`}>
                  {copy.images.alt}
                </label>
                <input
                  id={`alt-${image.id}`}
                  defaultValue={image.alt}
                  maxLength={200}
                  placeholder={copy.images.alt}
                  onBlur={(e) => {
                    const alt = e.target.value.trim();
                    if (alt && alt !== image.alt) {
                      run(() => updateProductImageAlt(image.id, alt));
                    }
                  }}
                  className={cn(inputClass, "h-10 text-[13px]")}
                />
                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={copy.images.moveUp}
                    disabled={pending || i === 0}
                    onClick={() => run(() => moveProductImage(image.id, -1))}
                  >
                    <ArrowLeft aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={copy.images.moveDown}
                    disabled={pending || i === images.length - 1}
                    onClick={() => run(() => moveProductImage(image.id, 1))}
                  >
                    <ArrowRight aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={copy.images.remove}
                    disabled={pending}
                    onClick={() => {
                      if (window.confirm(copy.images.confirmRemove)) {
                        run(() => deleteProductImage(image.id));
                      }
                    }}
                    className="ml-auto text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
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
        multiple
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => e.target.files?.length && upload(e.target.files)}
      />
      <Button
        type="button"
        variant="outline"
        disabled={uploading || images.length >= MAX_IMAGES}
        onClick={() => fileInput.current?.click()}
      >
        {uploading ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : (
          <ImagePlus aria-hidden />
        )}
        {uploading ? copy.images.uploading : copy.images.upload}
      </Button>
    </section>
  );
}
