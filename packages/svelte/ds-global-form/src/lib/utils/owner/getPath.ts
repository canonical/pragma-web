import splitPath from "./splitPath.js";

/**
 * Reads the value at a field's path in nested values, as `address.city` or
 * `contacts[0].email`. Returns `undefined` when the path stops early.
 * @note Pure.
 */
export default function getPath(values: unknown, name: string): unknown {
  let current = values;
  for (const segment of splitPath(name)) {
    if (typeof current !== "object" || current === null) return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}
