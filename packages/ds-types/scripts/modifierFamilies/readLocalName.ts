/**
 * Returns the last dot-separated segment of an IRI, which is the entity's
 * snake-case name: `https://ds.canonical.com/global.modifier.in_progress`
 * gives `in_progress`.
 */
export default function readLocalName(iri: string): string {
  return iri.slice(iri.lastIndexOf(".") + 1);
}
