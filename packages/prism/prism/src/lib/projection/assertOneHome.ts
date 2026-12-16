/**
 * Refuse a class that two routes claim as their home, one by its IRI and the
 * other by its compact name. The route table cannot tell that the two names
 * are the same class; whoever holds both, from the graph, checks here.
 *
 * @param homes - The site's home routes by class name, as `readHomes` reads
 *   them.
 * @param uri - The class's IRI.
 * @param curie - The class's compact name.
 * @throws When the IRI and the compact name have different home routes.
 */
export default function assertOneHome(
  homes: ReadonlyMap<string, string>,
  uri: string,
  curie: string,
): void {
  const byIri = homes.get(uri);
  const byName = homes.get(curie);

  if (byIri !== undefined && byName !== undefined && byIri !== byName) {
    throw new Error(
      `class "${curie}" is claimed by both "${byName}" and "${byIri}", once by its IRI`,
    );
  }
}
