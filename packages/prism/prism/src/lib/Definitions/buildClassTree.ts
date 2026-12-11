import type { ClassLink, ClassTree } from "./types.js";

/**
 * Classes as a forest by superclass: a class whose superclass is among them
 * hangs under it, any other is a root. A cycle of superclasses, a class its
 * own superclass included, is broken at its least IRI, which becomes a root,
 * so every class is in the forest exactly once, whatever the graph says. A
 * class listed twice counts once, where it is first listed.
 */
export default function buildClassTree<TClass extends ClassLink>(
  classes: readonly TClass[],
): ClassTree<TClass> {
  const firsts = new Map<string, TClass>();

  for (const entry of classes) {
    if (!firsts.has(entry.uri)) firsts.set(entry.uri, entry);
  }

  const unique = [...firsts.values()];
  const known = new Set(firsts.keys());
  const parentOf = new Map<string, string>();

  for (const { uri, superclass } of unique) {
    if (superclass && known.has(superclass.uri)) {
      parentOf.set(uri, superclass.uri);
    }
  }

  for (const { uri } of unique) {
    const path: string[] = [];
    let current: string | undefined = uri;

    while (current !== undefined && !path.includes(current)) {
      path.push(current);
      current = parentOf.get(current);
    }

    if (current !== undefined) {
      // IRIs compare by code point, the same in every locale.
      let least = current;

      for (const member of path.slice(path.indexOf(current))) {
        if (member < least) least = member;
      }

      parentOf.delete(least);
    }
  }

  const childrenOf = new Map<string, TClass[]>();
  const roots: TClass[] = [];

  for (const entry of unique) {
    const parent = parentOf.get(entry.uri);

    if (parent === undefined) {
      roots.push(entry);
    } else {
      childrenOf.set(parent, [...(childrenOf.get(parent) ?? []), entry]);
    }
  }

  return { roots, childrenOf, parentOf };
}
