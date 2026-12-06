import type { ReactNode } from "react";

export interface SiteLayoutProps {
  /** The navigation column: the site's name, its lenses and its utilities. */
  readonly navigation: ReactNode;
  /** A band above the page that stays in place while the page scrolls. */
  readonly header?: ReactNode;
  /** The page. */
  readonly children?: ReactNode;
  /** Extra classes for the frame, such as the site's own tokens. */
  readonly className?: string;
}
