// The customer list as CSV (/admin/customers/export). Pure, so it's tested.

export type CsvCell = string | number | null | undefined;

/**
 * One CSV cell. Quotes when needed, and starts with `'` anything a
 * spreadsheet would run as a formula (`=`, `+`, `-`, `@`, tab, return), so a
 * customer named `=HYPERLINK(…)` stays text.
 */
export function csvCell(value: CsvCell): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Rows of cells → CSV text with CRLF line ends (what Excel expects). */
export function toCsv(rows: readonly (readonly CsvCell[])[]): string {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
