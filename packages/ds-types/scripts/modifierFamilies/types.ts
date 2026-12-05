/** One modifier family, as the generated constants list it. */
export type ModifierFamilyEntry = {
  /** The family's IRI segment, such as `severity`. */
  name: string;
  /** The family's prefixed IRI, such as `ds:global.modifier_family.severity`. */
  iri: string;
  /** The IRI segments of its modifiers, in `ds:sort` order. */
  values: readonly string[];
};
