export type TermPageProps = {
  /** The lens's list route; a term's route is `name:term`. */
  readonly name: string;
  /** The term, a class or a property, by its compact name or IRI. */
  readonly term: string;
};
