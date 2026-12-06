import type { ComponentProps } from "react";
import type {
  PrismPageHeader_node$data,
  PrismPageHeader_node$key,
} from "../graphql/index.js";

/**
 * The slots a page header shows: the label, category, location, version,
 * status, description and the parents, three deep.
 */
export type PageHeaderSlots = PrismPageHeader_node$data["_meta"]["slots"];

type PageHeaderOwnProps = {
  /**
   * The thing the page shows, spread from the engine's
   * `PrismPageHeader_node` fragment.
   */
  readonly node: PrismPageHeader_node$key;
};

export type PageHeaderProps = PageHeaderOwnProps &
  Omit<ComponentProps<"header">, keyof PageHeaderOwnProps>;

type PageHeaderViewOwnProps = {
  /** The thing's IRI. */
  readonly uri: string;
  /** What the header shows. */
  readonly slots: PageHeaderSlots;
  /**
   * The name of the route that shows the thing. The plain header does not
   * link to the page it heads; an override may use it.
   */
  readonly home?: string;
};

/**
 * The plain page header's props. `children` are drawn last, so an override
 * or a page can add its own parts inside the plain header.
 */
export type PageHeaderViewProps = PageHeaderViewOwnProps &
  Omit<ComponentProps<"header">, keyof PageHeaderViewOwnProps>;
