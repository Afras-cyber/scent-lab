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

const relative = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
  style: "short",
});

/**
 * How long ago, for lists staff scan: `now`, `5 min ago`, `3 hr ago`,
 * `yesterday`. Past a week it falls back to the date.
 */
export function formatTimeAgo(iso: string, now = Date.now()): string {
  const minutes = Math.round((now - new Date(iso).getTime()) / 60_000);
  const hours = Math.round(minutes / 60);
  const days = Math.round(hours / 24);
  if (days >= 7) return formatDate(iso);
  const text =
    minutes < 1
      ? relative.format(0, "second")
      : minutes < 60
        ? relative.format(-minutes, "minute")
        : hours < 24
          ? relative.format(-hours, "hour")
          : relative.format(-days, "day");
  // "5 min. ago" → "5 min ago"
  return text.replaceAll(".", "");
}
