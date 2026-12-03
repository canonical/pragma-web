import splitPath from "./splitPath.js";

/** Tells whether a path segment is an array index. */
const isIndex = (segment: string) => /^\d+$/.test(segment);

/**
 * Writes the value at a field's path in nested values, as `address.city` or
 * `contacts[0].email`, creating the objects along the path, or an array where
 * the next segment is an index. Writing `undefined` drops the key, or leaves
 * an array's slot `undefined` so the later items keep their indices; it
 * creates nothing on the way.
 *
 * Each container is read back after it is created, so a `$state` proxy is
 * written through and stays reactive.
 * @note Impure: mutates `values` in place.
 */
export default function setPath(
  values: Record<string, unknown>,
  name: string,
  value: unknown,
): void {
  const segments = splitPath(name);
  const last = segments.pop();
  if (last === undefined) return;
  let parent: Record<string, unknown> = values;
  for (const [index, segment] of segments.entries()) {
    if (typeof parent[segment] !== "object" || parent[segment] === null) {
      if (value === undefined) return;
      const next = segments.at(index + 1) ?? last;
      parent[segment] = isIndex(next) ? [] : {};
    }
    parent = parent[segment] as Record<string, unknown>;
  }
  if (value !== undefined) parent[last] = value;
  else if (Array.isArray(parent)) parent[last] = undefined;
  else delete parent[last];
}
