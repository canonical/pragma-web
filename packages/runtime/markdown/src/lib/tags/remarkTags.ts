import type { Parents, Root, RootContent } from "mdast";
import type { MdxJsxFlowElement, MdxJsxTextElement } from "mdast-util-mdx-jsx";
import { visit } from "unist-util-visit";
import findTagAttributeProblem from "../attributes/findTagAttributeProblem.js";
import type { MarkdownError } from "../readMarkdown/types.js";
import { COLLAPSIBLE_WHITESPACE, DROPPED_WHITESPACE } from "./constants.js";
import isTagName from "./isTagName.js";
import type { RemarkTagsOptions } from "./types.js";

type TagNode = MdxJsxFlowElement | MdxJsxTextElement;

type Position = TagNode["position"];

/** Tell whether a node is a tag. */
function isTag(node: { type: string }): node is TagNode {
  return node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement";
}

/** Build an error at a position, or at the start of the text. */
function errorAt(message: string, position: Position): MarkdownError {
  /* v8 ignore start -- the parser gives every node and attribute a position;
     the fallback guards its optional type */
  return {
    line: position?.start.line ?? 1,
    column: position?.start.column ?? 1,
    message,
  };
  /* v8 ignore stop */
}

/**
 * Take the `<p>` away from a paragraph that holds only tags and whitespace,
 * as compiled MDX does, so a block tag is not drawn inside a paragraph.
 */
function unwrapParagraphs(tree: Root): void {
  visit(tree, "paragraph", (paragraph, index, parent) => {
    /* v8 ignore start -- a paragraph always has a parent */
    if (parent === undefined || index === undefined) {
      return;
    }
    /* v8 ignore stop */
    let some = false;
    for (const child of paragraph.children) {
      if (child.type === "mdxJsxTextElement") {
        some = true;
      } else if (
        !(child.type === "text" && COLLAPSIBLE_WHITESPACE.test(child.value))
      ) {
        return;
      }
    }
    /* v8 ignore start -- a paragraph never holds only whitespace */
    if (!some) {
      return;
    }
    /* v8 ignore stop */
    const kept: RootContent[] = [];
    for (const child of paragraph.children) {
      if (child.type === "mdxJsxTextElement") {
        kept.push({ ...child, type: "mdxJsxFlowElement" } as RootContent);
      } else if (
        !(child.type === "text" && DROPPED_WHITESPACE.test(child.value))
      ) {
        kept.push(child);
      }
    }
    (parent as Parents).children.splice(index, 1, ...(kept as never[]));
    return index;
  });
}

/**
 * Check one tag against the allowed tags and attributes, and turn it into
 * the element it is drawn as, with its attributes as properties.
 */
function transformTag(node: TagNode, { tags, errors }: RemarkTagsOptions) {
  const { name } = node;
  if (name === null) {
    errors.push(errorAt("Fragments (`<>`) are not allowed", node.position));
    return;
  }
  if (!isTagName(name)) {
    errors.push(
      errorAt(
        `\`<${name}>\` is an HTML element; only tags that start with a capital letter are allowed`,
        node.position,
      ),
    );
    return;
  }
  if (!tags.has(name)) {
    errors.push(errorAt(`\`<${name}>\` is not an allowed tag`, node.position));
    return;
  }
  const properties: Record<string, string | true> = {};
  for (const attribute of node.attributes) {
    const problem =
      attribute.type === "mdxJsxAttribute" &&
      (attribute.value === null || typeof attribute.value === "string")
        ? findTagAttributeProblem(attribute.name, attribute.value ?? true)
        : undefined;
    /* v8 ignore next -- the parser gives every attribute a position */
    const position = attribute.position ?? node.position;
    if (attribute.type === "mdxJsxExpressionAttribute") {
      errors.push(errorAt("Spread attributes are not allowed", position));
    } else if (
      attribute.value !== null &&
      typeof attribute.value !== "string"
    ) {
      errors.push(
        errorAt(
          `Attribute \`${attribute.name}\` must be a quoted string`,
          position,
        ),
      );
    } else if (problem !== undefined) {
      errors.push(errorAt(problem, position));
    } else {
      properties[attribute.name] = attribute.value ?? true;
    }
  }
  node.data = { ...node.data, hName: name, hProperties: properties };
}

/**
 * Check every tag of a text read with `remarkTagSyntax`, report the problems
 * with their positions, and turn the tags into the elements they are drawn
 * as. A paragraph that holds only tags loses its `<p>` first.
 */
export default function remarkTags(options: RemarkTagsOptions) {
  return (tree: Root): undefined => {
    unwrapParagraphs(tree);
    visit(tree, (node) => {
      if (isTag(node)) {
        transformTag(node, options);
      }
    });
  };
}
