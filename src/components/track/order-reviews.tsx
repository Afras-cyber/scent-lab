"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, PenLine, Star } from "lucide-react";
import { useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { trackConfig } from "@/config";
import { submitReview } from "@/features/reviews/actions";
import {
  reviewFormSchema,
  type ReviewFormValues,
  type SubmitReviewError,
  type SubmitReviewResult,
} from "@/features/reviews/schemas";
import type { TrackedOrder } from "@/features/track/schemas";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = trackConfig.review;

const inputClass =
  "h-12 w-full rounded-2xl border border-input bg-card px-4 text-[15px] text-heading outline-none placeholder:text-muted-foreground/80 focus-visible:border-gold focus-visible:ring-[3px] focus-visible:ring-ring/30 aria-invalid:border-destructive";

/** "Review your order": delivered orders only, one form per product. */
export function OrderReviews({ items }: { items: TrackedOrder["reviews"] }) {
  const [open, setOpen] = useState<string | null>(null);
  // Sent in this visit; the next lookup reports them as reviewed anyway.
  const [sent, setSent] = useState<string[]>([]);

  return (
    <section className="flex flex-col gap-4 rounded-[20px] border bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">{copy.title}</h2>
        <p className="text-sm text-muted-foreground">{copy.text}</p>
      </div>
      <ul className="flex flex-col divide-y">
        {items.map((item) => {
          const done = !item.token || sent.includes(item.product);
          return (
            <li
              key={item.product}
              className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-medium text-heading">{item.product}</span>
                {done ? (
                  <span className="inline-flex items-center gap-1.5 text-sm text-whatsapp">
                    <CheckCircle2 className="size-4" aria-hidden />
                    {sent.includes(item.product) ? copy.thanks : copy.done}
                  </span>
                ) : (
                  open !== item.product && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setOpen(item.product)}
                    >
                      <PenLine aria-hidden />
                      {copy.write}
                    </Button>
                  )
                )}
              </div>
              {!done && open === item.product && item.token && (
                <ReviewForm
                  token={item.token}
                  onCancel={() => setOpen(null)}
                  onSent={() => {
                    setSent((s) => [...s, item.product]);
                    setOpen(null);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ReviewForm({
  token,
  onCancel,
  onSent,
}: {
  token: string;
  onCancel: () => void;
  onSent: () => void;
}) {
  const id = useId();
  const [error, setError] = useState<SubmitReviewError | null>(null);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: { rating: 0, title: "", body: "", name: "", location: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    let result: SubmitReviewResult;
    try {
      result = await submitReview({ ...values, token });
    } catch {
      result = { ok: false, error: "SERVER_ERROR" };
    }
    if (result.ok || result.error === "ALREADY_REVIEWED") onSent();
    else setError(result.error);
  });

  const field = (name: keyof ReviewFormValues) => ({
    id: `${id}-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined,
  });
  const message = (name: keyof ReviewFormValues) =>
    errors[name]?.message && (
      <p id={`${id}-${name}-error`} className="text-xs text-destructive">
        {errors[name]?.message}
      </p>
    );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-4 rounded-2xl bg-muted/60 p-4 sm:p-5"
    >
      <Controller
        control={control}
        name="rating"
        render={({ field: { value, onChange } }) => (
          <fieldset
            className="flex flex-col gap-2"
            aria-describedby={errors.rating ? `${id}-rating-error` : undefined}
          >
            <legend className="mb-2 text-sm font-semibold text-heading">
              {copy.rating}
            </legend>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <label
                  key={n}
                  className="cursor-pointer rounded-full p-1 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40"
                >
                  <input
                    type="radio"
                    name={`${id}-rating`}
                    value={n}
                    checked={value === n}
                    onChange={() => onChange(n)}
                    className="sr-only"
                  />
                  <span className="sr-only">
                    {fillMessage(copy.stars, { count: n })}
                  </span>
                  <Star
                    className={cn(
                      "size-8 text-gold transition-transform hover:scale-110",
                      n <= value ? "fill-current" : "opacity-40",
                    )}
                    aria-hidden
                  />
                </label>
              ))}
            </div>
            {message("rating")}
          </fieldset>
        )}
      />
      <div className="flex flex-col gap-2">
        <label
          htmlFor={`${id}-title`}
          className="text-sm font-semibold text-heading"
        >
          {copy.reviewTitle}
        </label>
        <input
          {...register("title")}
          {...field("title")}
          maxLength={120}
          placeholder={copy.reviewTitlePlaceholder}
          className={inputClass}
        />
        {message("title")}
      </div>
      <div className="flex flex-col gap-2">
        <label
          htmlFor={`${id}-body`}
          className="text-sm font-semibold text-heading"
        >
          {copy.body}
        </label>
        <textarea
          {...register("body")}
          {...field("body")}
          rows={4}
          maxLength={2000}
          placeholder={copy.bodyPlaceholder}
          className={cn(inputClass, "h-auto resize-none py-3")}
        />
        {message("body")}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label
            htmlFor={`${id}-name`}
            className="text-sm font-semibold text-heading"
          >
            {copy.name}
          </label>
          <input
            {...register("name")}
            {...field("name")}
            maxLength={80}
            autoComplete="given-name"
            className={inputClass}
          />
          {message("name")}
        </div>
        <div className="flex flex-col gap-2">
          <label
            htmlFor={`${id}-location`}
            className="text-sm font-semibold text-heading"
          >
            {copy.location}
          </label>
          <input
            {...register("location")}
            {...field("location")}
            maxLength={80}
            placeholder={copy.locationPlaceholder}
            className={inputClass}
          />
          {message("location")}
        </div>
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {copy.errors[error]}
        </p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          type="submit"
          variant="gold"
          disabled={isSubmitting}
          className="sm:flex-1"
        >
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {isSubmitting ? copy.submitting : copy.submit}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {copy.cancel}
        </Button>
      </div>
    </form>
  );
}
