import type { ConcreteRequest, Variables } from "relay-runtime";

export interface SiteNavigationProps {
  /** Extra classes for the column. */
  readonly className?: string;
}

/** A route the navigation links to, as the router's `Link` takes it. */
export interface Destination {
  /** The route's name. */
  readonly to: string;
  readonly params?: Readonly<Record<string, string>>;
  readonly search?: Readonly<Record<string, string>>;
  readonly hash?: string;
  /** Set on a lens's list route: its label and key. */
  readonly lens?: { readonly label: string; readonly shortcut?: string };
  /** Set on a section header: whether its section is the open one. */
  readonly open?: boolean;
}

/** One section of a page, as its in-page index lists it. */
export interface PageSection {
  /** The id of the section's heading, the link's fragment. */
  readonly id: string;
  readonly title: string;
}

/**
 * A route's in-page index, read from the same query its page renders from,
 * so the server draws it in the navigation and the browser hydrates the
 * same rows. The page's sections must come from the same `sections`.
 */
export interface PageContents {
  /** The page's compiled query. */
  readonly query: ConcreteRequest;
  /** The page's variables from the route params. */
  readonly variables: (params: Readonly<Record<string, unknown>>) => Variables;
  /** The page's sections, from the query's data; none while it is missing. */
  readonly sections: (data: unknown) => readonly PageSection[];
}
