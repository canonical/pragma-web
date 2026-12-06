import { Parser, type Quad } from "n3";
import { DS_NAMESPACE, TIER } from "./constants.js";
import readLocalName from "./readLocalName.js";
import type { ModifierFamilyEntry } from "./types.js";

const RDF_TYPE = "http://www.w3.org/1999/02/22-rdf-syntax-ns#type";
const FAMILY_CLASS = `${DS_NAMESPACE}ModifierFamily`;
const HAS_MODIFIER = `${DS_NAMESPACE}hasModifier`;
const SORT = `${DS_NAMESPACE}sort`;
const TIER_PREDICATE = `${DS_NAMESPACE}tier`;
const TIER_IRI = `${DS_NAMESPACE}${TIER}`;

/**
 * Returns the tier's modifier families from Turtle documents, sorted by name.
 *
 * A family's values are its `ds:hasModifier` objects, ordered by each
 * modifier's `ds:sort`; modifiers with no `ds:sort` follow, in the order the
 * family lists them.
 */
export default function parseModifierFamilies(
  documents: readonly string[],
): ModifierFamilyEntry[] {
  const quads: Quad[] = documents.flatMap((document) =>
    new Parser().parse(document),
  );
  const objectsOf = (subject: string, predicate: string): string[] =>
    quads
      .filter(
        (quad) =>
          quad.subject.value === subject && quad.predicate.value === predicate,
      )
      .map((quad) => quad.object.value);
  const sortOf = (modifier: string): number => {
    const sort = objectsOf(modifier, SORT).at(0);
    return sort === undefined ? Number.POSITIVE_INFINITY : Number(sort);
  };

  return quads
    .filter(
      (quad) =>
        quad.predicate.value === RDF_TYPE && quad.object.value === FAMILY_CLASS,
    )
    .map((quad) => quad.subject.value)
    .filter((family) => objectsOf(family, TIER_PREDICATE).includes(TIER_IRI))
    .map((family) => ({
      name: readLocalName(family),
      iri: `ds:${family.slice(DS_NAMESPACE.length)}`,
      values: objectsOf(family, HAS_MODIFIER)
        .map((modifier, index) => ({ modifier, index, sort: sortOf(modifier) }))
        .sort((a, b) => a.sort - b.sort || a.index - b.index)
        .map(({ modifier }) => readLocalName(modifier)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
