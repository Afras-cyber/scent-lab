"use client";

import { FileText, Loader2, Upload, X } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";

import { checkoutConfig, commerceConfig } from "@/config";
import { shrinkSlip } from "@/features/checkout/slip-image";
import { slipFileProblem } from "@/lib/slip-file";
import { cn } from "@/lib/utils";

const copy = checkoutConfig.slip;

/**
 * Required bank slip: a drop zone / file button, then a preview (image) or
 * the file name (PDF) with Change and Remove. Large photos are shrunk in the
 * browser first so they pass the upload limit.
 */
export function SlipUpload({
  id,
  file,
  onChange,
  error,
  onError,
  disabled,
}: {
  id: string;
  file: File | null;
  onChange: (file: File | null) => void;
  /** Shown under the control (missing or unusable file). */
  error: string | null;
  onError: (message: string | null) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preparing, setPreparing] = useState(false);
  const [dragging, setDragging] = useState(false);
  // A data URL of the picked image, kept with its file: shown only while
  // that file is still the chosen one.
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(
    null,
  );
  const previewUrl = preview && preview.file === file ? preview.url : null;

  async function pick(picked: File | undefined) {
    if (!picked) return;
    if (slipFileProblem(picked) === "invalid") {
      onError(copy.invalid);
      return;
    }
    setPreparing(true);
    const ready = await shrinkSlip(picked);
    setPreparing(false);
    const problem = slipFileProblem(ready);
    if (problem) {
      onError(problem === "tooLarge" ? copy.tooLarge : copy.invalid);
      return;
    }
    onError(null);
    onChange(ready);
    setPreview(null);
    if (ready.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setPreview({ file: ready, url: reader.result });
        }
      };
      reader.readAsDataURL(ready);
    }
  }

  function onDrop(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    setDragging(false);
    if (!disabled) void pick(e.dataTransfer.files[0]);
  }

  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-heading">{copy.label}</span>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={commerceConfig.slip.types.join(",")}
        disabled={disabled || preparing}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="sr-only"
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          // Picking the same file again must still fire onChange.
          e.target.value = "";
        }}
      />

      {file && !preparing ? (
        <div className="flex items-center gap-3 rounded-2xl border bg-card p-3">
          <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
            {previewUrl ? (
              // A local data URL: next/image can't optimise it.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="" className="size-full object-cover" />
            ) : (
              <FileText className="size-6 text-heading" aria-hidden />
            )}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-semibold text-heading">
              {file.name}
            </span>
            <span className="text-xs text-muted-foreground">
              {formatSize(file.size)}
            </span>
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="rounded-full px-3 py-1.5 text-sm font-medium text-gold-ink hover:underline disabled:opacity-50"
          >
            {copy.change}
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(null)}
            aria-label={copy.remove}
            className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-heading disabled:opacity-50"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed bg-card px-4 py-6 text-center transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
            dragging
              ? "border-gold bg-gold/5"
              : error
                ? "border-destructive/60"
                : "border-input hover:border-gold",
            (disabled || preparing) && "pointer-events-none opacity-60",
          )}
        >
          {preparing ? (
            <>
              <Loader2 className="size-6 animate-spin text-gold" aria-hidden />
              <span className="text-sm text-muted-foreground">
                {copy.preparing}
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex size-11 items-center justify-center rounded-full bg-gold/15 text-gold-ink">
                <Upload className="size-5" aria-hidden />
              </span>
              <span className="text-sm font-semibold text-heading">
                {copy.drop}
              </span>
              <span className="text-xs text-muted-foreground">{copy.hint}</span>
            </>
          )}
        </label>
      )}

      {error && (
        <p id={errorId} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
