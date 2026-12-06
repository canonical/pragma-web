import type { ComponentType } from "react";

/** What the navigation shows for a lens: the `meta.lens` of its list route. */
export interface Lens {
  /** The lens's name, as the navigation and the search show it. */
  readonly label: string;
  /** A decorative icon drawn before the label; the label stays the name. */
  readonly icon?: ComponentType;
  /** One key that opens the lens from anywhere, such as `"2"`. */
  readonly shortcut?: string;
}

/**
 * The part of a route's `meta` Prism reads. A site declares its meta type
 * once, through the router's `RouterRegister`, as this type or a type that
 * extends it.
 */
export interface PrismRouteMeta {
  /** On a lens's list route: the lens's label, icon and shortcut. */
  readonly lens?: Lens;
  /**
   * On any other route of a lens, such as an item page: the name of the
   * lens's list route, so the navigation marks that lens as current.
   */
  readonly lensOf?: string;
  /**
   * On a route that shows one thing, with a `:uri` param: the class whose
   * things it shows, by its IRI or its compact name, such as `"ds:Component"`.
   * Chips, rows and cards link a thing to the home route of its nearest class
   * that has one, with the thing's IRI as `uri`. Name each class one way
   * across the route table: a class named once by IRI and once by compact
   * name would have two home routes.
   */
  readonly home?: string;
}

/** One lens as the navigation, the palette and the search page draw it. */
export interface LensEntry extends Lens {
  /** The name of the lens's list route. */
  readonly name: string;
  /** The address of the lens's list route. */
  readonly href: string;
}
