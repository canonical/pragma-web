import type { ClassName } from "./types.js";

/**
 * The first answer `lookup` gives along a chain of classes, nearest first,
 * asking each class by its IRI and then by its compact name.
 */
export default function findNearest<T>(
  chain: readonly ClassName[],
  lookup: (name: string) => T | undefined,
): T | undefined {
  for (const { uri, curie } of chain) {
    const answer = lookup(uri) ?? lookup(curie);

    if (answer !== undefined) return answer;
  }

  return undefined;
}
