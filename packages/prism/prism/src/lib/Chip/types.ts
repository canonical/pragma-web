import type { ComponentProps } from "react";
import type {
  PrismChip_node$data,
  PrismChip_node$key,
} from "../graphql/index.js";

/** The slots a chip shows: the thing's label. */
export type ChipSlots = PrismChip_node$data["_meta"]["slots"];

type ChipOwnProps = {
  /** The thing to draw, spread from the engine's `PrismChip_node` fragment. */
  readonly node: PrismChip_node$key;
  /**
   * Whether the chip links to the thing's page, when its class has a home
   * route. Turn it off inside a control that handles the choice itself.
   */
  readonly linked?: boolean;
};

export type ChipProps = ChipOwnProps &
  Omit<ComponentProps<"span">, keyof ChipOwnProps | "children">;

type ChipViewOwnProps = {
  /** The thing's IRI. */
  readonly uri: string;
  /** What the chip shows. */
  readonly slots: ChipSlots;
  /** The name of the route that shows the thing; without it, no link. */
  readonly home?: string;
};

export type ChipViewProps = ChipViewOwnProps &
  Omit<ComponentProps<"span">, keyof ChipViewOwnProps | "children">;
