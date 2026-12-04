import { z } from "zod";

// One schema for the admin collection form (React Hook Form) and the server
// action. The table re-checks the slug format and uniqueness.

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const collectionFormSchema = z.object({
  name: z.string().trim().min(2, "Enter the collection name").max(80),
  slug: z
    .string()
    .trim()
    .min(1, "Enter a URL name")
    .max(80)
    .regex(SLUG, "Lowercase letters, numbers and dashes only"),
  description: z.string().trim().max(300, "Use at most 300 characters"),
  isActive: z.boolean(),
});

export type CollectionFormValues = z.infer<typeof collectionFormSchema>;

export const EMPTY_COLLECTION: CollectionFormValues = {
  name: "",
  slug: "",
  description: "",
  isActive: true,
};

export const saveCollectionSchema = collectionFormSchema.extend({
  /** Missing for a new collection. */
  id: z.uuid().optional(),
});

export type SaveCollectionInput = z.infer<typeof saveCollectionSchema>;

export const COLLECTION_ACTION_ERRORS = [
  "INVALID_INPUT",
  "COLLECTION_NOT_FOUND",
  "SLUG_TAKEN",
  "IMAGE_INVALID",
  "SERVER_ERROR",
] as const;
export type CollectionActionError = (typeof COLLECTION_ACTION_ERRORS)[number];

export type CollectionActionResult<T = object> =
  ({ ok: true } & T) | { ok: false; error: CollectionActionError };
