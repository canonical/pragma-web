import type { HTMLAttributes, ReactNode } from "react";

export interface SiteLayoutProps extends HTMLAttributes<HTMLDivElement> {
  /** The navigation column: the site's name, its lenses and its utilities. */
  readonly navigation: ReactNode;
  /** A band above the page that stays in place while the page scrolls. */
  readonly header?: ReactNode;
  /** The page. */
  readonly children?: ReactNode;
}
