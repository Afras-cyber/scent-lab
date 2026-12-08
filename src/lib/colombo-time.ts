import { z } from "zod";

// Admin schedules (banners, offers) are typed in Sri Lanka time in
// `datetime-local` inputs and stored as timestamps.

/** Sri Lanka keeps one offset all year (no daylight saving). */
const COLOMBO_OFFSET = "+05:30";
const LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** `2026-12-11T09:00` typed in Sri Lanka time → an ISO timestamp. */
export function colomboInputToIso(local: string): string {
  return new Date(`${local}:00${COLOMBO_OFFSET}`).toISOString();
}

const colomboInput = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Colombo",
});

/** An ISO timestamp → the `datetime-local` value in Sri Lanka time. */
export function isoToColomboInput(iso: string): string {
  const parts = Object.fromEntries(
    colomboInput.formatToParts(new Date(iso)).map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** Midnight on the 1st of this month in Sri Lanka, as an ISO timestamp. */
export function startOfMonthColombo(now = new Date()): string {
  const month = isoToColomboInput(now.toISOString()).slice(0, 7);
  return colomboInputToIso(`${month}-01T00:00`);
}

/** A filled `datetime-local` value. */
export const colomboDateTime = z
  .string()
  .regex(LOCAL, "Pick a date and time")
  .refine((v) => !Number.isNaN(Date.parse(`${v}:00${COLOMBO_OFFSET}`)), {
    message: "Pick a date and time",
  });
