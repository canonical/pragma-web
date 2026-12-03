import { LINE_WIDTH } from "./constants.js";
import type { JsxTag } from "./types.js";

/**
 * Prints one attribute on its own line. A style object too wide for the line
 * puts each of its entries on a line of its own, as Biome does.
 */
const printAttribute = (attribute: string, indentation: string): string => {
  const line = `${indentation}${attribute}`;
  const style = attribute.match(/^style=\{\{ (.*) \}\}$/)?.at(1);
  if (line.length <= LINE_WIDTH || style === undefined) return line;
  const entries = style
    .split(/, (?=\w+: )/)
    .map((entry) => `${indentation}  ${entry},`);
  return [`${indentation}style={{`, ...entries, `${indentation}}}`].join("\n");
};

/**
 * Prints one tag at an indentation, the way Biome formats it: on one line when
 * it fits the line width or has a single attribute, otherwise with one
 * attribute per line.
 */
export default function printJsxTag(tag: JsxTag, indentation: string): string {
  if (tag.kind === "close") return `${indentation}</${tag.name}>`;
  const close = tag.kind === "self" ? " />" : ">";
  const line = `${indentation}<${[tag.name, ...tag.attributes].join(" ")}${close}`;
  if (line.length <= LINE_WIDTH || tag.attributes.length < 2) return line;
  return [
    `${indentation}<${tag.name}`,
    ...tag.attributes.map((attribute) =>
      printAttribute(attribute, `${indentation}  `),
    ),
    `${indentation}${close.trim()}`,
  ].join("\n");
}
