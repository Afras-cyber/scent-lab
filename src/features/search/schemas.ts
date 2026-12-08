import { z } from "zod";

/** Query of `GET /api/search`. Same limits as the shop's `q` and slugs. */
export const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(80),
  collection: z
    .string()
    .max(60)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .optional()
    .catch(undefined),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;
