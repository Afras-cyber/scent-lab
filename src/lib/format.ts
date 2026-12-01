import { siteConfig } from "@/config";

const lkr = new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 });

/** Formats whole rupees as `Rs 3,490`. */
export function formatLKR(amount: number): string {
  return `${siteConfig.currency.symbol} ${lkr.format(Math.round(amount))}`;
}

const dateTime = new Intl.DateTimeFormat("en-LK", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Colombo",
});

/** Formats a timestamp in Sri Lanka time, e.g. `30 Nov, 4:05 pm`. */
export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}

const date = new Intl.DateTimeFormat("en-LK", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Colombo",
});

/** Formats a timestamp as a Sri Lanka date, e.g. `Dec 1, 2026`. */
export function formatDate(iso: string): string {
  return date.format(new Date(iso));
}
