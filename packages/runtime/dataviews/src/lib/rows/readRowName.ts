import type { RowName, RowNameConfig } from "./types.js";

/** Whether a text can name a row: there is one, and it is not blank. */
const isName = (text: string | null): text is string =>
  text !== null && text.trim() !== "";

/**
 * A row's name: the application's, else its header cell's text, else its
 * identity. A blank text names nothing, given or read from the header. A row
 * named by its header's text can point at that cell rather than repeat it, but
 * never where the header draws its own cell, whose content is not that text.
 * Pure.
 *
 * @param config - The identity, and what may name the row before it.
 * @returns The name, and whether the header cell on screen says it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readRowName({
  id,
  label,
  header,
  drawsHeader,
}: RowNameConfig): RowName {
  if (isName(label)) {
    return { name: label, fromHeader: false };
  }
  return isName(header)
    ? { name: header, fromHeader: !drawsHeader }
    : { name: id, fromHeader: false };
}
