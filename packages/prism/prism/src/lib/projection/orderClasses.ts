import type { ClassName } from "./types.js";

/** A class as the graph gives it, with its own ancestors. */
export interface ClassWithAncestors {
  readonly uri: string;
  readonly _meta: { readonly curie: string };
  readonly superclasses: readonly unknown[];
}

/**
 * A thing's classes, nearest first: its own class, then its ancestors, each
 * after every class below it. An ancestor of a class has strictly fewer
 * ancestors than that class, so ordering by how many ancestors each has puts
 * every class before its superclasses, whatever order the graph lists them
 * in; ancestors on separate branches keep the graph's order.
 */
export default function orderClasses(
  type: ClassWithAncestors & {
    readonly superclasses: readonly ClassWithAncestors[];
  },
): readonly ClassName[] {
  const ancestors = [...type.superclasses].sort(
    (a, b) => b.superclasses.length - a.superclasses.length,
  );

  return [type, ...ancestors].map((entry) => ({
    uri: entry.uri,
    curie: entry._meta.curie,
  }));
}
