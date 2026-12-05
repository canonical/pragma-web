import type { Root } from "hast";
import type { Schema } from "hast-util-sanitize";
import { visit } from "unist-util-visit";
import findTagAttributeProblem from "../attributes/findTagAttributeProblem.js";
import { SANITIZE_SCHEMA } from "./constants.js";

/**
 * The sanitising schema for a tree that holds tags: `SANITIZE_SCHEMA`, which
 * also lets through each tag in `tagNames` with the attributes it carries in
 * this tree, except the ones `findTagAttributeProblem` refuses.
 *
 * The attributes are taken from the tree because a tag's attributes are
 * whatever its component accepts, which no list could know in advance. The
 * sanitiser still applies its protocol rules to them, so a tag's `href` or
 * `src` cannot carry an unsafe URL.
 */
export default function createTagSchema(
  tree: Root,
  tagNames: ReadonlySet<string>,
): Schema {
  const attributes: Record<string, Set<string>> = {};
  visit(tree, "element", (element) => {
    if (!tagNames.has(element.tagName)) {
      return;
    }
    const names = attributes[element.tagName] ?? new Set<string>();
    attributes[element.tagName] = names;
    for (const [name, value] of Object.entries(element.properties)) {
      if (findTagAttributeProblem(name, value) === undefined) {
        names.add(name);
      }
    }
  });
  return {
    ...SANITIZE_SCHEMA,
    tagNames: [
      /* v8 ignore start -- the default schema always lists tag names; the
         fallback guards its optional type */
      ...(SANITIZE_SCHEMA.tagNames ?? []),
      /* v8 ignore stop */
      ...tagNames,
    ],
    attributes: {
      ...SANITIZE_SCHEMA.attributes,
      ...Object.fromEntries(
        Object.entries(attributes).map(([tagName, names]) => [
          tagName,
          [...names],
        ]),
      ),
    },
  };
}
