import type { ComponentProps } from "react";
import type {
  PrismCard_node$data,
  PrismCard_node$key,
} from "../graphql/index.js";

/**
 * The slots a card shows: the label, category, location, version, status,
 * description and the first three facts.
 */
export type CardSlots = PrismCard_node$data["_meta"]["slots"];

type CardOwnProps = {
  /** The thing to draw, spread from the engine's `PrismCard_node` fragment. */
  readonly node: PrismCard_node$key;
  /**
   * Whether the label links to the thing's page, when its class has a home
   * route.
   */
  readonly linked?: boolean;
};

export type CardProps = CardOwnProps &
  Omit<ComponentProps<"div">, keyof CardOwnProps>;

type CardViewOwnProps = {
  /** The thing's IRI. */
  readonly uri: string;
  /** What the card shows. */
  readonly slots: CardSlots;
  /** The name of the route that shows the thing; without it, no link. */
  readonly home?: string;
};

/**
 * The plain card's props. `children` are drawn after the facts, so an
 * override can add its own parts inside the plain card.
 */
export type CardViewProps = CardViewOwnProps &
  Omit<ComponentProps<"div">, keyof CardViewOwnProps>;
