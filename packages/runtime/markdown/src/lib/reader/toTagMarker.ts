import { findTagAttributeProblem } from "../attributes/index.js";
import isTagName from "../tags/isTagName.js";
import type { MarkdownProperties } from "../tree/types.js";
import type { BuildContext, LexedTag, Point, TagMarker } from "./types.js";

/**
 * Check a lexed tag against the tags a text may use and the rules for
 * attributes, report each problem at its position, and return its marker,
 * with the attributes that are kept. `pointAt` places an offset of the text
 * the tag was lexed from.
 */
export default function toTagMarker(
  tag: LexedTag,
  pointAt: (offset: number) => Point,
  { tags, errors }: BuildContext,
): TagMarker {
  const at = pointAt(tag.start);
  const report = (message: string, where: Point) =>
    errors.push({ line: where.line, column: where.column, message });
  const { name } = tag;
  const marker = {
    type: "tag" as const,
    name: name ?? "",
    closing: tag.closing,
    selfClosing: tag.selfClosing,
    at,
  };
  const nameProblem =
    name === null
      ? "Fragments (`<>`) are not allowed"
      : !isTagName(name)
        ? `\`<${name}>\` is an HTML element; only tags that start with a capital letter are allowed`
        : tags?.has(name)
          ? undefined
          : `\`<${name}>\` is not an allowed tag`;
  if (nameProblem !== undefined) {
    // A refused name is reported once, at its opening; its attributes and
    // its closing need no report of their own.
    if (!tag.closing) {
      report(nameProblem, at);
    }
    return { ...marker, properties: {}, refused: true };
  }
  for (const problem of tag.problems) {
    report(problem.message, pointAt(problem.offset));
  }
  const properties: MarkdownProperties = {};
  for (const attribute of tag.attributes) {
    const problem =
      attribute.problem ??
      findTagAttributeProblem(attribute.name, attribute.value);
    if (problem === undefined) {
      properties[attribute.name] = attribute.value;
    } else {
      report(problem, pointAt(attribute.offset));
    }
  }
  return { ...marker, properties, refused: false };
}
