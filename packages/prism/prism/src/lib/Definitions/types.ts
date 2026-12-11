import type { AnyWrapper, DataRouteDefinition } from "@canonical/router-core";
import type { ReactElement } from "react";
import type {
  PrismDefinitionsQuery$data,
  PrismTermQuery$data,
} from "../graphql/index.js";
import type { Lens } from "../lens/index.js";

export type DefinitionsLensOptions<
  TName extends string,
  TUrl extends string,
> = {
  /** The name of the lens's list route; its others are `name:term` and `name:overview`. */
  readonly name: TName;
  /** The lens's address; a term is at `url/:term`, the overview at `url/overview`. */
  readonly url: TUrl;
  /** The lens's entry in the navigation. */
  readonly lens: Lens;
};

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

/** A class as the term query answers it. */
export type TermClass = NonNullable<PrismTermQuery$data["ontologyClass"]>;

/** A property as the term query answers it. */
export type TermProperty = NonNullable<PrismTermQuery$data["ontologyProperty"]>;

/** What `buildClassTree` reads of a class: its IRI and its superclass. */
export type ClassLink = {
  readonly uri: string;
  readonly superclass: { readonly uri: string } | null | undefined;
};

/** Classes as a forest by superclass, every class in it once. */
export type ClassTree<TClass extends ClassLink> = {
  /** The classes with no superclass among them, in their order. */
  readonly roots: readonly TClass[];
  /** The classes directly under each class, in their order. */
  readonly childrenOf: ReadonlyMap<string, readonly TClass[]>;
  /** Each class's superclass in the forest, when it has one. */
  readonly parentOf: ReadonlyMap<string, string>;
};

/** One class placed on the overview. */
export type OverviewNode = {
  readonly id: string;
  readonly label: string;
  /** The class's compact name, as its page's route param. */
  readonly term: string;
  readonly x: number;
  readonly y: number;
};

/** A class to its superclass. */
export type OverviewEdge = {
  readonly id: string;
  readonly source: string;
  readonly target: string;
};
