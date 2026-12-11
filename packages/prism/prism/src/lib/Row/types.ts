import type { ComponentProps } from "react";
import type {
  PrismRow_node$data,
  PrismRow_node$key,
} from "../graphql/index.js";

/** The slots a row shows: the thing's label, category and status. */
export type RowSlots = PrismRow_node$data["_meta"]["slots"];

type RowOwnProps = {
  /** The thing to draw, spread from the engine's `PrismRow_node` fragment. */
  readonly node: PrismRow_node$key;
  /**
   * Whether the label links to the thing's page, when its class has a home
   * route. Turn it off inside a control that handles the choice itself, such
   * as an option of a list box.
   */
  readonly linked?: boolean;
};

export type RowProps = RowOwnProps &
  Omit<ComponentProps<"div">, keyof RowOwnProps | "children">;

type RowViewOwnProps = {
  /** The thing's IRI. */
  readonly uri: string;
  /** What the row shows. */
  readonly slots: RowSlots;
  /** The name of the route that shows the thing; without it, no link. */
  readonly home?: string;
};

export type RowViewProps = RowViewOwnProps &
  Omit<ComponentProps<"div">, keyof RowViewOwnProps | "children">;
