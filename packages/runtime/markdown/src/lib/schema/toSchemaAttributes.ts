import type { Schema } from "hast-util-sanitize";
import type { ElementProperties } from "../elements/types.js";

/**
 * Spell `ElementProperties` as a sanitising schema's `attributes`: a
 * property any value or URL may fill is listed by name, and one with allowed
 * values as `[name, ...values]`. URLs are checked by the schema's
 * `protocols`.
 */
export default function toSchemaAttributes(
  elements: ElementProperties,
): NonNullable<Schema["attributes"]> {
  return Object.fromEntries(
    Object.entries(elements).map(([tagName, rules]) => [
      tagName,
      Object.entries(rules).map(([name, rule]) =>
        typeof rule === "object" ? [name, ...rule] : name,
      ),
    ]),
  );
}
