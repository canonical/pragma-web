import type { TagList } from "./types.js";

/**
 * List the names of a tag list: each name of a list, or each key of a
 * components map whose entry holds a component. An entry with no component
 * (`undefined` or `null`) is not a tag: reading reports it as unknown, and
 * a guard refuses it, so no drawer draws it as a bare element.
 */
export default function listTagNames(tags: TagList): string[] {
  if (Symbol.iterator in tags) {
    return [...(tags as Iterable<string>)];
  }
  return Object.entries(tags).flatMap(([name, entry]) =>
    entry === undefined || entry === null ? [] : [name],
  );
}
