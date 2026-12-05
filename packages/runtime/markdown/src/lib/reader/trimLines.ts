import { LINE_ENDING } from "./constants.js";

/** Trim spaces and tabs from the start, the end, or both, of a line. */
function trimLine(line: string, start: boolean, end: boolean): string {
  let from = 0;
  let to = line.length;
  if (start) {
    while (line[from] === " " || line[from] === "\t") {
      from += 1;
    }
  }
  if (end) {
    while (to > from && (line[to - 1] === " " || line[to - 1] === "\t")) {
      to -= 1;
    }
  }
  return line.slice(from, to);
}

/**
 * Trim the spaces and tabs around each line ending of a text, keeping the
 * line endings and the text's own start and end, as Markdown renderers do
 * for the text of a paragraph.
 */
export default function trimLines(value: string): string {
  let result = "";
  let start = 0;
  for (const match of value.matchAll(LINE_ENDING)) {
    result += trimLine(value.slice(start, match.index), start > 0, true);
    result += match[0];
    start = match.index + match[0].length;
  }
  return result + trimLine(value.slice(start), start > 0, false);
}
