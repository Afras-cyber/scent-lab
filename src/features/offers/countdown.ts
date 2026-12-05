const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Time left until `endsAt`: "2d 01h 00m" from a day out, "01h 20m 05s" in
 * the last day. Null once it has ended.
 */
export function formatCountdown(endsAt: string, now: number): string | null {
  const left = Math.floor((Date.parse(endsAt) - now) / 1000);
  if (!(left > 0)) return null;
  const days = Math.floor(left / 86_400);
  const hours = Math.floor((left % 86_400) / 3600);
  const minutes = Math.floor((left % 3600) / 60);
  const seconds = left % 60;
  return days > 0
    ? `${days}d ${pad(hours)}h ${pad(minutes)}m`
    : `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
}
