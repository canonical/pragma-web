import type { RouteName } from "@canonical/router-core";
import type { RegisteredRouteMap } from "@canonical/router-react";
import type { AnchorHTMLAttributes } from "react";
import type {
  PrismClasses_node$key,
  PrismRow_node$key,
} from "../graphql/index.js";
import type { PrismSearchQuery } from "../searchQuery/index.js";

export interface CommandPaletteProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "children"> {
  /** The lenses the palette finds, by the name of each lens's list route. */
  readonly items: readonly RouteName<RegisteredRouteMap>[];
  /**
   * The name of the route that shows the search page. The palette's trigger
   * links to it, so the search still works without scripts, and a query
   * that matches no lens is sent to it.
   */
  readonly search: RouteName<RegisteredRouteMap>;
  /**
   * Whether the palette also finds things in the graph, through its
   * `search` field, drawn as rows after the lenses. Leave it off for a graph
   * that does not serve that field.
   */
  readonly graph?: boolean;
}

export interface ThingOptionsProps {
  /** The search query's variables, from `searchVariables`. */
  readonly variables: PrismSearchQuery["variables"];
  /** The position, in the whole list, of the first thing. */
  readonly start: number;
  /** The position of the option the arrow keys have reached, or -1. */
  readonly active: number;
  /** The id of the option at a position in the whole list. */
  readonly optionId: (index: number) => string;
  /** How each listed thing is opened, by its position, filled by the options. */
  readonly choices: Map<number, () => void>;
  /** Told how many things are listed, so the arrow keys can reach them. */
  readonly onCount: (count: number) => void;
  /** Opens a thing's page: the home route's name and the thing's IRI. */
  readonly onChoose: (home: string, uri: string) => void;
}

export interface ThingOptionProps
  extends Pick<ThingOptionsProps, "choices" | "onChoose"> {
  readonly node: PrismClasses_node$key & PrismRow_node$key;
  /** The option's position in the whole list. */
  readonly index: number;
  readonly id: string;
  readonly selected: boolean;
}
