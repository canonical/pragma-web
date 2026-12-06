import type { Token } from "markdown-it";
import findLineStarts from "./findLineStarts.js";
import type { Locator, Point } from "./types.js";

/** The number at an index of a list the locator built, which holds it. */
function numberAt(list: readonly number[], index: number): number {
  const value = list.at(index);
  /* v8 ignore next -- the locator reads only indexes its lists hold */
  return value ?? 0;
}

/** Find the last index of a sorted list whose value is at most `value`. */
function findFloor(sorted: readonly number[], value: number): number {
  let low = 0;
  let high = sorted.length - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (numberAt(sorted, middle) <= value) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }
  return low;
}

/**
 * Create the locator of a text as the parser read it: the line and column
 * of an offset of the text, and of an offset of a line of inline content.
 *
 * Inline content is the text of a paragraph, a heading or a table cell with
 * the markers of its containers and its indentation taken away, so each of
 * its lines is found in its source line once, and kept.
 *
 * @note Keeps what it has found for each inline token, so locating many
 * tags of one paragraph stays linear.
 */
export default function createLocator(source: string): Locator {
  const lineStarts = findLineStarts(source);
  const sourceLine = (line: number) =>
    source.slice(
      numberAt(lineStarts, line),
      (lineStarts.at(line + 1) ?? source.length + 1) - 1,
    );
  const found = new WeakMap<
    Token,
    { starts: number[]; columns: Map<number, number> }
  >();
  const pointAt = (offset: number): Point => {
    const line = findFloor(lineStarts, offset);
    return {
      line: line + 1,
      column: offset - numberAt(lineStarts, line) + 1,
    };
  };
  const pointInInline = (token: Token, offset: number): Point => {
    const first = (token.map as [number, number])[0];
    let known = found.get(token);
    if (known === undefined) {
      known = { starts: findLineStarts(token.content), columns: new Map() };
      found.set(token, known);
    }
    const index = findFloor(known.starts, offset);
    const start = numberAt(known.starts, index);
    let column = known.columns.get(index);
    if (column === undefined) {
      const content = token.content.slice(
        start,
        (known.starts.at(index + 1) ?? token.content.length + 1) - 1,
      );
      const line = sourceLine(first + index);
      const candidates = [
        line.length - content.length,
        line.trimEnd().length - content.length,
      ];
      column =
        candidates.find(
          (candidate) => candidate >= 0 && line.startsWith(content, candidate),
        ) ?? Math.max(0, line.indexOf(content));
      known.columns.set(index, column);
    }
    return { line: first + index + 1, column: column + offset - start + 1 };
  };
  return { pointAt, pointInInline };
}
