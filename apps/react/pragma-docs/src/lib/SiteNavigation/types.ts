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
  /** Set on a lens's list route: its label and key. */
  readonly lens?: { readonly label: string; readonly shortcut?: string };
}
