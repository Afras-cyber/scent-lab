"use client";

import "@/lib/zod-config";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheck, Loader2, Star, Store } from "lucide-react";
import Image from "next/image";
import { useId, useState, type ReactNode } from "react";
import {
  Controller,
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from "react-hook-form";

import { Button } from "@/components/ui/button";
import { reviewsConfig } from "@/config";
import { submitLinkReviews } from "@/features/reviews/actions";
import type { ReviewLinkOrder } from "@/features/reviews/link-queries";
import {
  linkReviewFormSchema,
  shopCardKey,
  type LinkReviewFormValues,
  type SubmitLinkReviewsResult,
  type SubmitReviewError,
} from "@/features/reviews/schemas";
import { cn } from "@/lib/utils";
import { fillMessage } from "@/lib/whatsapp/link";

import { ThanksDialog } from "./thanks-dialog";

const copy = reviewsConfig.link;
const MIN_BODY = 10;

// On phones the keyboard scrolls a focused field into view; the margin keeps
// it above the sticky Submit bar and the bottom nav.
const inputClass =
  "h-12 w-full scroll-mb-40 lg:scroll-mb-0 rounded-2xl border border-input bg-background px-4 text-base text-heading outline-none placeholder:text-muted-foreground/80 focus-visible:border-gold focus-visible:ring-[3px] focus-visible:ring-ring/30 aria-invalid:border-destructive";

type Card = {
  key: string;
  productId: string | null;
  name: string;
  image: string | null;
};

/**
 * Phone-first review form: the greeting, one card per product still to
 * review (stars first, the text box opens once a star is tapped), an
 * optional "How was our service?" card, the name to show, and one Submit
 * button stuck above the bottom nav. Sent cards turn into a "thanks" row.
 */
export function ReviewLinkForm({
  token,
  order,
}: {
  token: string;
  order: ReviewLinkOrder;
}) {
  const id = useId();
  const cards: Card[] = [
    ...order.items
      .filter((i) => !i.reviewed)
      .map((i) => ({
        key: i.productId,
        productId: i.productId,
        name: i.name,
        image: i.image,
      })),
    ...(order.shopReviewed
      ? []
      : [
          {
            key: shopCardKey,
            productId: null,
            name: copy.shop.title,
            image: null,
          },
        ]),
  ];
  const alreadyDone = order.items.filter((i) => i.reviewed);

  const [sent, setSent] = useState<string[]>([]);
  const [failed, setFailed] = useState<Record<string, SubmitReviewError>>({});
  const [error, setError] = useState<SubmitReviewError | null>(null);
  const [thanksFor, setThanksFor] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LinkReviewFormValues>({
    resolver: zodResolver(linkReviewFormSchema),
    defaultValues: {
      name: order.firstName,
      location: "",
      cards: cards.map((c) => ({
        productId: c.productId,
        rating: 0,
        body: "",
      })),
    },
  });
  const { fields } = useFieldArray({ control, name: "cards" });
  const watched = useWatch({ control, name: "cards" });
  const open = cards.filter((c) => !sent.includes(c.key));
  const rated = watched.filter(
    (c, i) => c.rating > 0 && !sent.includes(cards[i]!.key),
  ).length;

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    const toSend = values.cards.filter(
      (c, i) => c.rating > 0 && !sent.includes(cards[i]!.key),
    );
    let result: SubmitLinkReviewsResult;
    try {
      result = await submitLinkReviews({
        token,
        name: values.name,
        location: values.location,
        cards: toSend.map((c) => ({ ...c, body: c.body.trim() })),
      });
    } catch {
      result = { ok: false, error: "SERVER_ERROR" };
    }
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSent((s) => [...s, ...result.done]);
    setFailed(result.failed);
    if (result.done.length > 0) setThanksFor(values.name.split(/\s+/)[0]!);
  });

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 pb-28 lg:pb-0">
      <header className="relative overflow-hidden rounded-[20px] bg-brand-gradient px-5 py-6 text-brand-foreground sm:px-7 sm:py-8">
        <span className="absolute -top-16 -right-16 size-48 rounded-full bg-gold/15 blur-3xl" />
        <span className="relative inline-flex rounded-full border border-gold/40 bg-white/5 px-3 py-1 text-[11px] font-semibold tracking-[0.18em] text-gold uppercase">
          {copy.eyebrow}
        </span>
        <h1 className="relative mt-3 text-[26px] leading-tight text-brand-foreground sm:text-3xl">
          {fillMessage(copy.greeting, { name: order.firstName })}
        </h1>
        <p className="relative mt-2 text-sm text-brand-foreground/75 sm:text-[15px]">
          {copy.intro}
        </p>
        <p className="relative mt-4 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-brand-foreground/90">
          {fillMessage(copy.order, { orderCode: order.code })}
        </p>
      </header>

      <form
        onSubmit={onSubmit}
        noValidate
        aria-labelledby={`${id}-title`}
        className="flex flex-col gap-4"
      >
        <h2 id={`${id}-title`} className="sr-only">
          {copy.title}
        </h2>
        {fields.map((field, i) => {
          const card = cards[i]!;
          return sent.includes(card.key) ? (
            <DoneRow key={field.id} name={card.name} image={card.image} />
          ) : (
            <ReviewCard
              key={field.id}
              index={i}
              card={card}
              control={control}
              register={register}
              errors={errors}
              failed={failed[card.key]}
            />
          );
        })}
        {alreadyDone.map((item) => (
          <DoneRow key={item.productId} name={item.name} image={item.image} />
        ))}
        {order.shopReviewed && <DoneRow name={copy.shop.title} image={null} />}

        {open.length > 0 && (
          <section className="flex flex-col gap-4 rounded-[20px] bg-card p-5 shadow-sm">
            <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              {copy.you}
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id={`${id}-name`}
                label={copy.name}
                error={errors.name?.message}
                input={
                  <input
                    {...register("name")}
                    id={`${id}-name`}
                    maxLength={80}
                    autoComplete="given-name"
                    aria-invalid={errors.name ? true : undefined}
                    className={inputClass}
                  />
                }
              />
              <TextField
                id={`${id}-location`}
                label={copy.location}
                error={errors.location?.message}
                input={
                  <input
                    {...register("location")}
                    id={`${id}-location`}
                    maxLength={80}
                    autoComplete="address-level2"
                    placeholder={copy.locationPlaceholder}
                    className={inputClass}
                  />
                }
              />
            </div>
          </section>
        )}

        {open.length > 0 && (
          <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 flex flex-col gap-2 border-t bg-card px-5 py-3 shadow-[0_-4px_16px_rgb(0_0_0/0.06)] lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
            {(errors.cards?.message || errors.cards?.root || error) && (
              <p role="alert" className="text-center text-sm text-destructive">
                {error ? copy.errors[error] : copy.needOne}
              </p>
            )}
            <Button
              type="submit"
              variant="gold"
              size="lg"
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
              {isSubmitting
                ? copy.submitting
                : rated > 1
                  ? fillMessage(copy.submitMany, { count: rated })
                  : copy.submit}
            </Button>
          </div>
        )}
      </form>

      <ThanksDialog name={thanksFor} onClose={() => setThanksFor(null)} />
    </div>
  );
}

function ReviewCard({
  index,
  card,
  control,
  register,
  errors,
  failed,
}: {
  index: number;
  card: Card;
  control: Control<LinkReviewFormValues>;
  register: UseFormRegister<LinkReviewFormValues>;
  errors: FieldErrors<LinkReviewFormValues>;
  failed: SubmitReviewError | undefined;
}) {
  const id = useId();
  const rating = useWatch({ control, name: `cards.${index}.rating` });
  const body = useWatch({ control, name: `cards.${index}.body` });
  const cardErrors = errors.cards?.[index];
  const shop = card.productId === null;
  const left = MIN_BODY - body.trim().length;

  return (
    <section
      aria-labelledby={`${id}-name`}
      className={cn(
        "flex flex-col gap-4 rounded-[20px] bg-card p-5 shadow-sm transition-shadow",
        rating > 0 && "ring-1 ring-gold/40",
      )}
    >
      <div className="flex items-center gap-3">
        {shop ? (
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-gradient text-gold">
            <Store className="size-6" aria-hidden />
          </span>
        ) : (
          <Image
            src={card.image!}
            alt=""
            width={112}
            height={112}
            className="size-14 shrink-0 rounded-2xl bg-muted object-cover"
          />
        )}
        <div className="min-w-0 flex-1">
          <h3
            id={`${id}-name`}
            className="font-serif text-lg leading-snug text-heading"
          >
            {card.name}
          </h3>
          {shop && (
            <p className="text-sm text-muted-foreground">
              {copy.shop.text}{" "}
              <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">
                {copy.shop.optional}
              </span>
            </p>
          )}
        </div>
      </div>

      <Controller
        control={control}
        name={`cards.${index}.rating`}
        render={({ field: { value, onChange } }) => (
          <fieldset className="flex flex-col items-center gap-1">
            <legend className="sr-only">
              {fillMessage(copy.ratingLegend, { product: card.name })}
            </legend>
            <div className="flex">
              {[1, 2, 3, 4, 5].map((n) => (
                <label
                  key={n}
                  className="cursor-pointer rounded-full p-1.5 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40"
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
                      "size-9 text-gold transition-transform active:scale-90 motion-safe:hover:scale-110",
                      n <= value ? "fill-current" : "opacity-35",
                    )}
                    strokeWidth={1.5}
                    aria-hidden
                  />
                </label>
              ))}
            </div>
            <p
              aria-live="polite"
              className="h-5 text-sm font-medium text-gold-ink"
            >
              {value > 0 ? copy.ratingWords[value - 1] : ""}
            </p>
            {cardErrors?.rating?.message && (
              <p className="text-xs text-destructive">
                {cardErrors.rating.message}
              </p>
            )}
          </fieldset>
        )}
      />

      {(rating > 0 || body) && (
        <div className="flex flex-col gap-1.5 motion-safe:animate-fade-in">
          <label htmlFor={`${id}-body`} className="sr-only">
            {copy.bodyLabel}
          </label>
          <textarea
            {...register(`cards.${index}.body`)}
            id={`${id}-body`}
            rows={3}
            maxLength={2000}
            placeholder={shop ? copy.shop.placeholder : copy.bodyPlaceholder}
            aria-invalid={cardErrors?.body ? true : undefined}
            className={cn(inputClass, "h-auto resize-none py-3")}
          />
          <p
            className={cn(
              "text-xs",
              cardErrors?.body ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {cardErrors?.body?.message ??
              (left > 0 ? fillMessage(copy.bodyShort, { count: left }) : "")}
          </p>
        </div>
      )}

      {failed && (
        <p role="alert" className="text-sm text-destructive">
          {copy.errors[failed]}
        </p>
      )}
    </section>
  );
}

function DoneRow({ name, image }: { name: string; image: string | null }) {
  return (
    <div className="flex items-center gap-3 rounded-[20px] bg-card/70 px-5 py-4">
      {image ? (
        <Image
          src={image}
          alt=""
          width={80}
          height={80}
          className="size-10 shrink-0 rounded-xl bg-muted object-cover"
        />
      ) : (
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-gradient text-gold">
          <Store className="size-5" aria-hidden />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium text-heading">
          {name}
        </span>
        <span className="inline-flex items-center gap-1 text-xs text-whatsapp">
          <CircleCheck className="size-3.5" aria-hidden />
          {copy.done}
        </span>
      </span>
    </div>
  );
}

function TextField({
  id,
  label,
  error,
  input,
}: {
  id: string;
  label: string;
  error: string | undefined;
  input: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-heading">
        {label}
      </label>
      {input}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
