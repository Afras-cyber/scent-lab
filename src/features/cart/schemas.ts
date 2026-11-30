import { z } from "zod";

import { commerceConfig } from "@/config";

/** `?ids=` on `/api/cart`: a comma list of variant ids. */
export const cartIdsSchema = z
  .string()
  .transform((s) => [...new Set(s.split(",").filter(Boolean))])
  .pipe(z.array(z.uuid()).min(1).max(commerceConfig.maxLinesPerOrder));
