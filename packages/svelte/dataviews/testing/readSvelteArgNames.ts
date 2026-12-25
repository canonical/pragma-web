import { type AST, parse } from "svelte/compiler";
import readArgNames from "./readArgNames.js";

/** What an attribute is written as: its text, or its expression's. */
const readAttribute = (
  source: string,
  { attributes }: AST.Component,
  name: string,
): string | undefined => {
  const attribute = attributes.find(
    (given) => given.type === "Attribute" && given.name === name,
  );
  return attribute === undefined
    ? undefined
    : source.slice(attribute.start + `${name}={`.length, attribute.end - 1);
};

/**
 * Read the names of the args each story of a Svelte file starts with, its
 * meta's and its own, from the file's text: the file is not run. It is spelled
 * as the TypeScript story file it stands for, and read as one is. Pure.
 *
 * @param source - The story file's text.
 * @param exportNames - The exports that write its stories.
 * @returns The names for each export, sorted.
 * @throws When the args of the meta or of a story are not plain objects,
 * written in place, or a story takes in attributes from somewhere else.
 */
export default function readSvelteArgNames(
  source: string,
  exportNames: readonly string[],
): Readonly<Record<string, readonly string[]>> {
  const { module, fragment } = parse(source, { modern: true });
  const script = source
    .slice(module?.start, module?.end)
    .replace(/^<script[^>]*>|<\/script>$/g, "")
    .replace("const { Story } = defineMeta(", "const meta = (");
  const stories = fragment.nodes
    .filter((node) => node.type === "Component")
    .filter(({ name }) => name === "Story")
    .map((story) => {
      const name =
        readAttribute(source, story, "exportName") ??
        readAttribute(source, story, "name");
      if (story.attributes.some(({ type }) => type === "SpreadAttribute")) {
        throw new Error(`the story "${name}" is spread from somewhere else`);
      }
      const args = readAttribute(source, story, "args");
      return `export const ${name} = {${args === undefined ? "" : `args: ${args}`}};`;
    });
  return readArgNames([script, ...stories].join("\n"), exportNames);
}
