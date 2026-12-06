import type { Token } from "markdown-it";
import buildInline from "./buildInline.js";
import { createElement } from "./createNodes.js";
import joinNodes from "./joinNodes.js";
import readToken from "./readToken.js";
import type { BuildContext, BuildElement } from "./types.js";

/** The alignment a cell's token carries, as its `align` property. */
function toAlignment(token: Token): { align?: string } {
  const align = /text-align:(\w+)/.exec(
    String(token.attrGet("style") ?? ""),
  )?.[1];
  return align === undefined ? {} : { align };
}

/**
 * Build a table from its opening token at `start`: a `thead` holding the
 * header row, and a `tbody` holding the other rows if any, each cell with
 * its column's alignment.
 */
export default function buildTable(
  start: number,
  context: BuildContext,
): [BuildElement, number] {
  const { tokens } = context;
  const rows: BuildElement[] = [];
  let cells: BuildElement[] = [];
  let rowLines: [number, number] | null = null;
  let index = start + 1;
  for (; readToken(tokens, index).type !== "table_close"; index += 1) {
    const token = readToken(tokens, index);
    if (token.type === "tr_open") {
      cells = [];
      rowLines = token.map;
    } else if (token.type === "tr_close") {
      rows.push(createElement("tr", {}, joinNodes(cells, true)));
    } else if (token.type === "th_open" || token.type === "td_open") {
      // A cell's content is placed on its row's line: markdown-it gives
      // cells no line of their own.
      const inline = readToken(tokens, index + 1);
      inline.map ??= rowLines;
      cells.push(
        createElement(
          token.tag,
          toAlignment(token),
          buildInline(inline, context),
        ),
      );
      index += 2;
    }
  }
  const [head, ...body] = rows;
  const sections = [
    createElement("thead", {}, joinNodes([head as BuildElement], true)),
  ];
  if (body.length > 0) {
    sections.push(createElement("tbody", {}, joinNodes(body, true)));
  }
  return [createElement("table", {}, joinNodes(sections, true)), index + 1];
}
