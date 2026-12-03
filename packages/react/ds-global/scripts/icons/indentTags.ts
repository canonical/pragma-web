import printJsxTag from "./printJsxTag.js";
import type { JsxTag } from "./types.js";

/** Prints every tag on its own line, indented by its depth. */
export default function indentTags(
  tags: readonly JsxTag[],
  depth: number,
): string {
  const lines: string[] = [];
  let level = depth;
  for (const tag of tags) {
    if (tag.kind === "close") level -= 1;
    lines.push(printJsxTag(tag, "  ".repeat(level)));
    if (tag.kind === "open") level += 1;
  }
  return lines.join("\n");
}
