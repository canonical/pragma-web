/**
 * Gathers the text of every style rule a document applies, so a part of the page can be drawn elsewhere with
 * the same rules.
 *
 * A stylesheet served by another site does not let its rules be read; it is passed over, and whatever it
 * styled, a web font above all, falls back to the browser's own.
 *
 * @param from - The document.
 * @returns The text of each top-level rule, in order.
 */
export default function collectStyles(from: Document): string[] {
  const rules: string[] = [];
  for (const sheet of Array.from(from.styleSheets)) {
    try {
      for (const rule of Array.from(sheet.cssRules)) rules.push(rule.cssText);
    } catch {
      // Not readable from this page: left out.
    }
  }
  return rules;
}
