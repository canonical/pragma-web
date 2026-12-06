import type { Token } from "markdown-it";
import { findAutolinks } from "../autolinks/index.js";
import type { MarkdownProperties, MarkdownText } from "../tree/types.js";
import normalizeUri from "../urls/normalizeUri.js";
import { FOOTNOTE_REFERENCE } from "./addFootnoteSyntax.js";
import { TEXT_TAG } from "./addTagSyntax.js";
import { createElement, createText } from "./createNodes.js";
import foldTags from "./foldTags.js";
import referenceFootnote from "./referenceFootnote.js";
import toAltText from "./toAltText.js";
import toTagMarker from "./toTagMarker.js";
import trimLines from "./trimLines.js";
import type {
  BuildContext,
  BuildElement,
  BuildNode,
  LexedTag,
  TooDeep,
} from "./types.js";

/** The element each opening token of inline markup becomes. */
const MARKUP: Readonly<Record<string, string>> = {
  em_open: "em",
  strong_open: "strong",
  s_open: "del",
};

/** The properties of a link: its URL, and its title if any. */
function toLinkProperties(token: Token): MarkdownProperties {
  const title = token.attrGet("title");
  return {
    /* v8 ignore next -- markdown-it gives every link an href */
    href: normalizeUri(String(token.attrGet("href") ?? "")),
    ...(title === null ? {} : { title }),
  };
}

/** The properties of an image: its URL, its description, and its title if any. */
function toImageProperties(token: Token): MarkdownProperties {
  const title = token.attrGet("title");
  return {
    /* v8 ignore next -- markdown-it gives every image a src */
    src: normalizeUri(String(token.attrGet("src") ?? "")),
    alt: toAltText(token.children as Token[]),
    ...(title === null ? {} : { title }),
  };
}

/**
 * Finish the text of built inline content: trim each text node around its
 * line endings, and, outside links and code, split it into the literal
 * autolinks GFM reads in it. Each piece is a text node of its own.
 */
function finishText(nodes: readonly BuildNode[], inLink: boolean): BuildNode[] {
  return nodes.flatMap((node): BuildNode[] => {
    if (node.type === "element") {
      node.children = finishText(
        node.children,
        inLink || node.tagName === "a" || node.tagName === "code",
      );
      return [node];
    }
    if (node.type !== "text") {
      return [node];
    }
    if (inLink) {
      return [createText(trimLines(node.value))];
    }
    return findAutolinks(node.value).map((piece) =>
      piece.href === undefined
        ? createText(trimLines(piece.text))
        : createElement("a", { href: normalizeUri(piece.href) }, [
            createText(trimLines(piece.text)),
          ]),
    );
  });
}

/**
 * Fold the tags of inline content at every level: a tag opened inside
 * emphasis must close inside it.
 */
function foldNested(nodes: BuildNode[], context: BuildContext): BuildNode[] {
  for (const node of nodes) {
    if (node.type === "element") {
      node.children = foldNested(node.children, context);
    }
  }
  return foldTags(nodes, "the paragraph", context);
}

/**
 * Build the phrasing content of an inline token (a paragraph's, a heading's
 * or a table cell's) as it is drawn: text, with adjacent text merged as the
 * parser merges it; emphasis, strong emphasis, strikethrough, code, links,
 * images, hard breaks, footnote references and raw HTML; and tags, folded
 * into elements. Markup nesting deeper than the limit throws `TooDeep`.
 */
export default function buildInline(
  token: Token,
  context: BuildContext,
): BuildNode[] {
  const root: BuildNode[] = [];
  const open: BuildElement[] = [];
  const sealed = new WeakSet<MarkdownText>();
  const current = () => open.at(-1)?.children ?? root;
  const pushText = (value: string) => {
    const children = current();
    const last = children.at(-1);
    if (last?.type === "text" && !sealed.has(last)) {
      last.value += value;
    } else if (value !== "") {
      children.push(createText(value));
    }
  };
  const openElement = (element: BuildElement) => {
    if (open.length >= context.maxDepth) {
      const tooDeep: TooDeep = {
        tooDeep: true,
        at: context.locator.pointInInline(token, 0),
      };
      throw tooDeep;
    }
    current().push(element);
    open.push(element);
  };
  // A link never holds another: an autolink in a link's text is drawn as
  // its text, and a footnote reference, a link of its own, is moved to just
  // after the outermost link, so a browser never splits the markup.
  let inLink = false;
  let unopened = 0;
  const moved: BuildElement[] = [];
  for (const child of token.children as Token[]) {
    const markup = MARKUP[child.type];
    if (markup !== undefined) {
      openElement(createElement(markup));
    } else if (child.type === "link_open") {
      if (inLink) {
        unopened += 1;
      } else {
        openElement(createElement("a", toLinkProperties(child)));
        inLink = true;
      }
    } else if (child.type === "link_close" && unopened > 0) {
      unopened -= 1;
    } else if (child.type === "link_close") {
      open.pop();
      inLink = false;
      current().push(...moved.splice(0));
    } else if (child.nesting === -1) {
      open.pop();
    } else if (child.type === "softbreak") {
      pushText("\n");
    } else if (child.type === "hardbreak") {
      const lineEnding = createText("\n");
      sealed.add(lineEnding);
      current().push(createElement("br"), lineEnding);
    } else if (child.type === "code_inline") {
      current().push(createElement("code", {}, [createText(child.content)]));
    } else if (child.type === "image") {
      current().push(createElement("img", toImageProperties(child)));
    } else if (child.type === "html_inline") {
      current().push({ type: "raw", value: child.content });
    } else if (child.type === FOOTNOTE_REFERENCE) {
      const reference = referenceFootnote(
        (child.meta as { label: string }).label,
        context.footnotes,
      );
      (inLink ? moved : current()).push(reference);
    } else if (child.type === TEXT_TAG) {
      current().push(
        toTagMarker(
          child.meta as LexedTag,
          (offset) => context.locator.pointInInline(token, offset),
          context,
        ),
      );
    } else {
      pushText(child.content);
    }
  }
  return finishText(
    context.tags === undefined ? root : foldNested(root, context),
    false,
  );
}
