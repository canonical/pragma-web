/**
 * Text as a case writes it: every run of white space, a non-breaking space
 * included, is one space.
 */
export default function readPlainText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}
