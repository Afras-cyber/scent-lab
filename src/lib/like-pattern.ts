/** `%`, `_` and `\` match literally in an ilike pattern. */
export function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, "\\$&")}%`;
}
