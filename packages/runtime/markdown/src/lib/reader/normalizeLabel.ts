/**
 * Normalise a footnote label the way GFM compares labels: runs of
 * whitespace become one space, the ends are trimmed, and the case is folded
 * by lower-casing, then upper-casing.
 */
export default function normalizeLabel(label: string): string {
  return label
    .replace(/[\t\n\r ]+/g, " ")
    .replace(/^ | $/g, "")
    .toLowerCase()
    .toUpperCase();
}
