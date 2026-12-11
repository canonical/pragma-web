import type { CatalogItem_component$key } from "#relay/__generated__/CatalogItem_component.graphql.js";
import type { CatalogLayout } from "../catalogFilters.js";

/** The entry name's heading level: 2 in a plain list, 3 under a group. */
export type CatalogItemHeadingLevel = 2 | 3;

export interface CatalogItemProps {
  /** Additional CSS class names. */
  className?: string;
  /** Fragment ref of the component this entry presents. */
  readonly component: CatalogItem_component$key;
  /**
   * The catalog layout: `thumbnails` and `cards` show the screenshot and the
   * name, `list` the name only. Defaults to `thumbnails`.
   */
  readonly layout?: CatalogLayout;
  /** The name's heading level in thumbnails and cards. Defaults to 3. */
  readonly headingLevel?: CatalogItemHeadingLevel;
}
