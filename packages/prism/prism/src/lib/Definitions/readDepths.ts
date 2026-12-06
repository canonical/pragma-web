/**
 * How many superclasses above each class, within the given classes, before
 * the chain leaves them. A cycle stops the walk after as many steps as there
 * are classes.
 */
export default function readDepths(
  classes: readonly {
    readonly uri: string;
    readonly superclass: { readonly uri: string } | null | undefined;
  }[],
): ReadonlyMap<string, number> {
  const parentOf = new Map(
    classes.map(({ uri, superclass }) => [uri, superclass?.uri]),
  );

  return new Map(
    classes.map(({ uri }) => {
      let depth = 0;
      let parent = parentOf.get(uri);

      while (
        parent !== undefined &&
        parentOf.has(parent) &&
        depth < classes.length
      ) {
        depth += 1;
        parent = parentOf.get(parent);
      }

      return [uri, depth];
    }),
  );
}
