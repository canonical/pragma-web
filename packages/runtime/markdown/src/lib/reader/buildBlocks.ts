import type { Token } from "markdown-it";
import {
  COLLAPSIBLE_WHITESPACE,
  DROPPED_WHITESPACE,
} from "../tags/constants.js";
import { FLOW_TAG } from "./addTagSyntax.js";
import buildInline from "./buildInline.js";
import buildTable from "./buildTable.js";
import { UNCLOSED_HTML } from "./constants.js";
import { createElement, createText } from "./createNodes.js";
import foldTags from "./foldTags.js";
import joinNodes from "./joinNodes.js";
import markAdmonition from "./markAdmonition.js";
import markTaskItem from "./markTaskItem.js";
import readToken from "./readToken.js";
import toTagMarker from "./toTagMarker.js";
import type {
  BuildContext,
  BuildElement,
  BuildNode,
  LexedTag,
  TooDeep,
} from "./types.js";

/**
 * Throw `TooDeep` at an opening token whose element would nest deeper than
 * the limit: a token's level is the depth of the element it opens, less
 * one.
 */
function checkDepth(token: Token, context: BuildContext): void {
  if (token.nesting === 1 && token.level >= context.maxDepth) {
    const tooDeep: TooDeep = {
      tooDeep: true,
      at: { line: (token.map as [number, number])[0] + 1, column: 1 },
    };
    throw tooDeep;
  }
}

/** Tell whether a node is an element made from a tag. */
function isTagElement(node: BuildNode, context: BuildContext): boolean {
  return node.type === "element" && context.tags?.has(node.tagName) === true;
}

/**
 * Build a paragraph: a `p` holding its content, or, when the text may use
 * tags and the paragraph holds only tags and whitespace, those tags on
 * their own, as MDX reads them, without the whitespace HTML drops.
 */
function buildParagraph(token: Token, context: BuildContext): BuildNode[] {
  const children = buildInline(token, context);
  const onlyTags =
    context.tags !== undefined &&
    children.some((child) => isTagElement(child, context)) &&
    children.every(
      (child) =>
        isTagElement(child, context) ||
        (child.type === "text" && COLLAPSIBLE_WHITESPACE.test(child.value)),
    );
  if (!onlyTags) {
    return [createElement("p", {}, children)];
  }
  return children.filter(
    (child) => !(child.type === "text" && DROPPED_WHITESPACE.test(child.value)),
  );
}

/** Build a fenced or indented code block: `pre` holding `code`. */
function buildCode(token: Token, context: BuildContext): BuildElement {
  // An info string is trimmed of spaces and tabs only, and its first word
  // ends at ASCII whitespace, so a no-break space is part of it.
  const info =
    token.type === "fence"
      ? context.unescape(token.info).replace(/^[ \t]+/, "")
      : "";
  const [language = ""] = info.split(/[\t\n\f\r ]/, 1);
  const meta = info.slice(language.length).replace(/^[\t\n\f\r ]+/, "");
  const value = token.content.endsWith("\n")
    ? token.content.slice(0, -1)
    : token.content;
  const code = createElement(
    "code",
    language === "" ? {} : { className: [`language-${language}`] },
    [createText(value === "" ? "" : `${value}\n`)],
  );
  if (meta !== "") {
    code.data = { meta };
  }
  return createElement("pre", {}, [code]);
}

/**
 * The raw HTML of an HTML block, without its last line ending, unless the
 * block, at the top of the text, opens with a start condition that only an
 * end marker closes (`<script`, `<pre`, `<style`, `<textarea`, a comment, a
 * processing instruction, a declaration or CDATA) and no end marker closes
 * it: it then runs to the end of the text, final line ending included, if
 * the text has one. In a container, a block ends with its container.
 */
function toRawValue(token: Token, context: BuildContext): string {
  const lines = token.content.split("\n");
  const last = lines.at(-2) ?? "";
  const opening = token.content.trimStart();
  const unclosed =
    token.level === 0 &&
    !context.addedLineEnding &&
    UNCLOSED_HTML.some(
      ([start, end]) => start.test(opening) && !end.test(last),
    );
  return unclosed ? token.content : token.content.replace(/\n$/, "");
}

/** Tell whether a list holds a paragraph it draws as one: a loose list. */
function isLooseList(tokens: readonly Token[], open: number, close: number) {
  const level = readToken(tokens, open).level + 2;
  for (let index = open + 1; index < close; index += 1) {
    const token = readToken(tokens, index);
    if (
      token.type === "paragraph_open" &&
      token.level === level &&
      !token.hidden
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Build a list item's element from the blocks it holds: in a tight list,
 * a paragraph's content stands in the item without its `p`; a task item
 * starts with its checkbox.
 */
function buildListItem(
  blocks: BuildNode[],
  loose: boolean,
  checked: boolean | undefined,
): BuildElement {
  const properties = checked === undefined ? {} : markTaskItem(blocks, checked);
  const children: BuildNode[] = [];
  blocks.forEach((block, index) => {
    const isParagraph = block.type === "element" && block.tagName === "p";
    if (loose || index !== 0 || !isParagraph) {
      children.push(createText("\n"));
    }
    if (isParagraph && !loose) {
      children.push(...block.children);
    } else {
      children.push(block);
    }
  });
  const tail = blocks.at(-1);
  if (
    tail !== undefined &&
    (loose || tail.type !== "element" || tail.tagName !== "p")
  ) {
    children.push(createText("\n"));
  }
  return createElement("li", properties, children);
}

/**
 * Build the blocks of the tokens from `start` up to the closing token of
 * type `close` (or the end), and return them with the index after it.
 * Containers recurse; markdown-it's nesting limit bounds the recursion.
 */
export default function buildBlocks(
  start: number,
  close: string | undefined,
  context: BuildContext,
): [BuildNode[], number] {
  const { tokens } = context;
  const blocks: BuildNode[] = [];
  let index = start;
  while (index < tokens.length) {
    const token = readToken(tokens, index);
    if (token.type === close) {
      return [blocks, index + 1];
    }
    checkDepth(token, context);
    if (token.type === "paragraph_open") {
      blocks.push(...buildParagraph(readToken(tokens, index + 1), context));
      index += 3;
    } else if (token.type === "heading_open") {
      const inline = readToken(tokens, index + 1);
      blocks.push(createElement(token.tag, {}, buildInline(inline, context)));
      index += 3;
    } else if (token.type === "blockquote_open") {
      const [children, next] = buildBlocks(
        index + 1,
        "blockquote_close",
        context,
      );
      const quote = createElement(
        "blockquote",
        {},
        context.tags === undefined
          ? children
          : foldTags(children, "the blockquote", context),
      );
      markAdmonition(quote);
      quote.children = joinNodes(quote.children, true);
      blocks.push(quote);
      index = next;
    } else if (
      token.type === "bullet_list_open" ||
      token.type === "ordered_list_open"
    ) {
      const [list, next] = buildList(index, context);
      blocks.push(list);
      index = next;
    } else if (token.type === "fence" || token.type === "code_block") {
      blocks.push(buildCode(token, context));
      index += 1;
    } else if (token.type === "hr") {
      blocks.push(createElement("hr"));
      index += 1;
    } else if (token.type === "html_block") {
      blocks.push({ type: "raw", value: toRawValue(token, context) });
      index += 1;
    } else if (token.type === "table_open") {
      const [table, next] = buildTable(index, context);
      blocks.push(table);
      index = next;
    } else if (token.type === FLOW_TAG) {
      blocks.push(
        toTagMarker(token.meta as LexedTag, context.locator.pointAt, context),
      );
      index += 1;
    } else {
      // Every other kind of block token is handled above, and this one
      // opens a footnote definition, drawn in the footnotes section.
      index = (context.footnotes.closes.get(index) as number) + 1;
    }
  }
  return [blocks, index];
}

/** Build a bullet or ordered list from its opening token at `start`. */
function buildList(
  start: number,
  context: BuildContext,
): [BuildElement, number] {
  const { tokens } = context;
  const open = readToken(tokens, start);
  const ordered = open.type === "ordered_list_open";
  const close = ordered ? "ordered_list_close" : "bullet_list_close";
  const items: BuildElement[] = [];
  const pending: { blocks: BuildNode[]; checked: boolean | undefined }[] = [];
  let index = start + 1;
  while (readToken(tokens, index).type !== close) {
    const item = readToken(tokens, index);
    checkDepth(item, context);
    const [blocks, next] = buildBlocks(index + 1, "list_item_close", context);
    pending.push({
      blocks:
        context.tags === undefined
          ? blocks
          : foldTags(blocks, "the list item", context),
      checked: item.meta?.checked as boolean | undefined,
    });
    index = next;
  }
  const loose = isLooseList(tokens, start, index);
  for (const { blocks, checked } of pending) {
    items.push(buildListItem(blocks, loose, checked));
  }
  const properties: BuildElement["properties"] = {};
  const first = Number(open.attrGet("start") ?? 1);
  if (ordered && first !== 1) {
    properties.start = first;
  }
  if (items.some((item) => item.properties.className !== undefined)) {
    properties.className = ["contains-task-list"];
  }
  return [
    createElement(ordered ? "ol" : "ul", properties, joinNodes(items, true)),
    index + 1,
  ];
}
