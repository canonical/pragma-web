import type { MarkdownProperties } from "../tree/types.js";
import { hasLinkScheme, isSafeUrl } from "../urls/index.js";
import { ELEMENT_PROPERTIES } from "./constants.js";
import type { AllowedValue, PropertyRule } from "./types.js";

/** Tell whether a single value is one of the allowed values. */
function isAllowedValue(
  allowed: readonly AllowedValue[],
  value: unknown,
): boolean {
  return allowed.some((item) =>
    item instanceof RegExp ? item.test(String(value)) : item === value,
  );
}

/** Tell whether a value is a plain string, number or boolean. */
function isPrimitive(value: unknown): value is string | number | boolean {
  return (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  );
}

/**
 * Return the value a property keeps under a rule, or `undefined` when the
 * rule refuses it.
 */
function applyRule(
  rule: PropertyRule,
  value: unknown,
): MarkdownProperties[string] | undefined {
  if (rule === "url") {
    return typeof value === "string" && isSafeUrl(value) ? value : undefined;
  }
  if (rule === true) {
    return isPrimitive(value) ? value : undefined;
  }
  if (Array.isArray(value)) {
    return value.length > 0 &&
      value.every(
        (item) =>
          (typeof item === "string" || typeof item === "number") &&
          isAllowedValue(rule, item),
      )
      ? (value as (string | number)[])
      : undefined;
  }
  return isPrimitive(value) && isAllowedValue(rule, value) ? value : undefined;
}

/** The properties that hold ids, which start with the reading's id prefix. */
const ID_PROPERTIES: ReadonlySet<string> = new Set(["id", "ariaDescribedBy"]);

/**
 * Return the value an id property keeps under a rule: each id must start
 * with the id prefix, and the rest is checked as `ELEMENT_PROPERTIES` lists
 * it, without the prefix. `undefined` when the rule refuses it.
 */
function applyIdRule(
  rule: PropertyRule,
  value: unknown,
  idPrefix: string,
): MarkdownProperties[string] | undefined {
  const ids = Array.isArray(value) ? value : [value];
  if (!ids.every((id) => typeof id === "string" && id.startsWith(idPrefix))) {
    return undefined;
  }
  const bare = ids.map((id: string) => id.slice(idPrefix.length));
  const kept = applyRule(rule, Array.isArray(value) ? bare : bare[0]);
  if (kept === undefined) {
    return undefined;
  }
  return Array.isArray(kept)
    ? kept.map((id) => `${idPrefix}${id}`)
    : `${idPrefix}${kept}`;
}

/**
 * Keep the properties of an HTML element that `ELEMENT_PROPERTIES` allows
 * for its tag, with values its rules accept, and a URL only when its
 * protocol is safe. An id, and a reference to one (`aria-describedby`),
 * must start with `idPrefix`, the prefix the tree was read with, and is
 * checked without it. A link's `href` that uses one of `linkSchemes` is
 * kept as written. Every other property is dropped, and an element not
 * listed keeps none. The input is not modified.
 */
export default function filterElementProperties(
  tagName: string,
  properties: { readonly [name: string]: unknown },
  {
    idPrefix = "",
    linkSchemes = new Set<string>(),
  }: {
    readonly idPrefix?: string;
    readonly linkSchemes?: ReadonlySet<string>;
  } = {},
): MarkdownProperties {
  const rules = Object.hasOwn(ELEMENT_PROPERTIES, tagName)
    ? ELEMENT_PROPERTIES[tagName]
    : undefined;
  const result: MarkdownProperties = {};
  for (const [name, value] of Object.entries(properties)) {
    if (rules !== undefined && Object.hasOwn(rules, name)) {
      const rule = rules[name] as PropertyRule;
      const listed =
        tagName === "a" &&
        name === "href" &&
        typeof value === "string" &&
        hasLinkScheme(value, linkSchemes);
      const kept = listed
        ? (value as string)
        : ID_PROPERTIES.has(name)
          ? applyIdRule(rule, value, idPrefix)
          : applyRule(rule, value);
      if (kept !== undefined) {
        result[name] = kept;
      }
    }
  }
  return result;
}
