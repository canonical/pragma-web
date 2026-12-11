import type { Ontologies } from "./types.js";

/**
 * How a term is named in its route: a class by its compact name, which the
 * graph accepts wherever it accepts the IRI; anything else by its IRI.
 */
export default function readTermKey(
  ontologies: Ontologies,
): ReadonlyMap<string, string> {
  return new Map(
    ontologies.flatMap(({ classes }) =>
      classes.map(({ uri, _meta }) => [uri, _meta.curie] as const),
    ),
  );
}
