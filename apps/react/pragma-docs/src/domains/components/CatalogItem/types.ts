import type { CatalogItem_component$key } from "#relay/__generated__/CatalogItem_component.graphql.js";
import type { CatalogLayout } from "../catalogFilters.js";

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
}
