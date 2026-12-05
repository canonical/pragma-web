import formatJsxAttribute from "./formatJsxAttribute.js";
import type { JsxTag } from "./types.js";

/** Reads one normalized SVG tag into its JSX name and attributes. */
export default function parseJsxTag(tag: string): JsxTag {
  const name = tag.match(/^<\/?([\w-]+)/)?.at(1) ?? "";
  if (tag.startsWith("</")) return { kind: "close", name, attributes: [] };
  const attributes = [...tag.matchAll(/\s([\w:-]+)="([^"]*)"/g)].map(
    ([, attribute = "", value = ""]) => formatJsxAttribute(attribute, value),
  );
  return { kind: tag.endsWith("/>") ? "self" : "open", name, attributes };
}
