import splitPath from "./splitPath.js";

/**
 * Writes a field name in one form, its segments joined with `.`, so both path
 * forms name one field: `contacts[0].email` gives `contacts.0.email`.
 * @note Pure.
 */
export default function normalizePath(name: string): string {
  return splitPath(name).join(".");
}
