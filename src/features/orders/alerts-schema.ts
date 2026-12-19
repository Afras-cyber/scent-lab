import { z } from "zod";

// The alerts route's query. Kept apart from `alerts.ts`, which the panel
// imports on every page and must stay free of Zod.

export const orderAlertsSchema = z.object({
  since: z.iso.datetime({ offset: true }).optional(),
});
