import type {
  AnyWrapper,
  DataRouteDefinition,
} from "@canonical/router-core";
import type { ReactElement, ReactNode } from "react";
import type { PrismDefinitionsQuery$data } from "../graphql/index.js";
import type { Lens } from "../lens/index.js";

export interface DefinitionsLensOptions<
  TName extends string,
  TUrl extends string,
> {
  /** The name of the lens's list route; its others are `name:term` and `name:overview`. */
  readonly name: TName;
  /** The lens's address; a term is at `url/:term`, the overview at `url/overview`. */
  readonly url: TUrl;
  /** The lens's entry in the navigation. */
  readonly lens: Lens;
}

/** The routes of the Definitions lens. */
export type DefinitionsLensRoutes<TName extends string, TUrl extends string> = {
  readonly [TKey in TName]: DataRouteDefinition<
    TUrl,
    undefined,
    ReactElement,
    readonly [AnyWrapper]
  >;
} & {
  readonly [TKey in `${TName}:term`]: DataRouteDefinition<
    `${TUrl}/:term`,
    undefined,
    ReactElement,
    readonly [AnyWrapper]
  >;
} & {
  readonly [TKey in `${TName}:overview`]: DataRouteDefinition<
    `${TUrl}/overview`,
    undefined,
    ReactElement
  >;
};

/** The ontologies the graph has loaded, as the definitions query answers. */
export type Ontologies = PrismDefinitionsQuery$data["ontologies"];

/** One class of an ontology. */
export type OntologyClassEntry = Ontologies[number]["classes"][number];

export interface DefinitionsFrameProps {
  /** The lens's list route; a term's route is `name:term`. */
  readonly name: string;
  /** The page beside the tree. */
  readonly children: ReactNode;
}

export interface DefinitionsTreeProps {
  readonly name: string;
  readonly ontologies: Ontologies;
  /** The term on show, by its route param. */
  readonly term: string;
}

export interface TermPageProps {
  readonly name: string;
  readonly term: string;
}

export interface DefinitionsOverviewProps {
  readonly name: string;
  readonly label: string;
}

export interface OverviewCanvasProps {
  readonly name: string;
  readonly ontologies: Ontologies;
}

/** One class placed on the overview. */
export interface OverviewNode {
  readonly id: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
}

/** A class to its superclass. */
export interface OverviewEdge {
  readonly id: string;
  readonly source: string;
  readonly target: string;
}
