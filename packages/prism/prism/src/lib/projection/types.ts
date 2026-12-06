import type { ComponentType } from "react";

/** A class as a chain names it: its IRI and its compact name. */
export interface ClassName {
  readonly uri: string;
  readonly curie: string;
}

/** What a projection needs to know about a thing before drawing it. */
export interface Projection<TProps> {
  /** The thing's IRI. */
  readonly uri: string;
  /** The site's replacement for this projection, from the nearest class. */
  readonly Override: ComponentType<TProps> | undefined;
  /** The name of the route that shows the thing, from the nearest class. */
  readonly home: string | undefined;
}
