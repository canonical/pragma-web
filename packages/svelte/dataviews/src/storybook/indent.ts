/**
 * Indent a piece of shown code by one level, leaving its empty lines empty.
 * Pure.
 *
 * @param text - The code, of one line or more.
 * @returns The code, two spaces further in.
 */
export default function indent(text: string): string {
  return text.replaceAll(/^(?=.)/gm, "  ");
}
