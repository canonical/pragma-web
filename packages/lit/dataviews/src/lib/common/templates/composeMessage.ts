import { html, type TemplateResult } from "lit";

/** A private-use character no message holds, around the place of a part. */
const MARK = "\uE000";
const PLACED = /\uE000(\d+)\uE000/;

/**
 * Write a sentence around names that may be drawn, such as a column's
 * heading: a name that is text goes into the sentence as it is, and one that
 * is a template stands where the words put it.
 *
 * @param word - Writes the sentence; `place` gives it each name's stand-in.
 * @returns The sentence: text where every name was text, a template otherwise.
 */
export default function composeMessage(
  word: (place: (name: string | TemplateResult) => string) => string,
): string | TemplateResult {
  const drawn: TemplateResult[] = [];
  const text = word((name) => {
    if (typeof name === "string") {
      return name;
    }
    drawn.push(name);
    return `${MARK}${drawn.length - 1}${MARK}`;
  });
  if (drawn.length === 0) {
    return text;
  }
  return html`${text
    .split(PLACED)
    .map((piece, at) => (at % 2 === 0 ? piece : drawn.at(Number(piece))))}`;
}
