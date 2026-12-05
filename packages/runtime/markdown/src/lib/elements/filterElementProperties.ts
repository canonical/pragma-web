import type { MarkdownProperties } from "../tree/types.js";
import { sanitizeUrl } from "../urls/index.js";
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
    return typeof value === "string" ? sanitizeUrl(value) : undefined;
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

/**
 * Keep the properties of an HTML element that `ELEMENT_PROPERTIES` allows
 * for its tag, with values its rules accept, and a URL emptied when its
 * protocol is not safe. Every other property is dropped, and an element not
 * listed keeps none. The input is not modified.
 */
export default function filterElementProperties(
  tagName: string,
  properties: { readonly [name: string]: unknown },
): MarkdownProperties {
  const rules = Object.hasOwn(ELEMENT_PROPERTIES, tagName)
    ? ELEMENT_PROPERTIES[tagName]
    : undefined;
  const result: MarkdownProperties = {};
  for (const [name, value] of Object.entries(properties)) {
    if (rules !== undefined && Object.hasOwn(rules, name)) {
      const kept = applyRule(rules[name] as PropertyRule, value);
      if (kept !== undefined) {
        result[name] = kept;
      }
    }
  }
  return result;
}
