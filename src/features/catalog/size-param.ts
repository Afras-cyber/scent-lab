/** `?size=` value for a variant: "12ml attar" → "12ml-attar". */
export function sizeParam(label: string) {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
