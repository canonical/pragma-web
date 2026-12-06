import type {
  AnyWrapper,
  DataRouteDefinition,
  StandardSchemaV1,
} from "@canonical/router-core";
import type { ComponentType, ReactElement } from "react";
import type { Environment } from "relay-runtime";
import type {
  PrismCard_node$key,
  PrismChip_node$key,
} from "../graphql/index.js";
import type { Lens } from "../lens/index.js";

/** What a view of a thing, or a section of one, receives: the thing's IRI. */
export type EntityViewProps = {
  /** The thing's IRI. */
  readonly uri: string;
};

/**
 * Fetches what a view or a section reads into the site's Relay environment,
 * ahead of its page, for the thing at `uri`. It is the view's route's `warm`,
 * so the server renders what it fetched.
 */
export type EntityWarm = (
  uri: string,
  options: { readonly environment: Environment; readonly signal: AbortSignal },
) => Promise<void>;

/** One part of a view drawn as sections, under its own heading. */
export type EntitySection = {
  /**
   * Its id, unique in its view: the anchor of its heading, so a link can
   * point to the section.
   */
  readonly id: string;
  /** Its heading. */
  readonly heading: string;
  /** What it draws. */
  readonly content: ComponentType<EntityViewProps>;
  /** Fetches what it draws, so the server renders it. */
  readonly warm?: EntityWarm;
};

/**
 * One view of a thing: a route of its own beside the thing's other views,
 * under the header they share. It draws either one component or a list of
 * sections.
 */
export type EntityView =
  | {
      /** Its name in the list of the thing's views. */
      readonly label: string;
      /** What it draws. */
      readonly content: ComponentType<EntityViewProps>;
      /** Fetches what it draws, so the server renders it. */
      readonly warm?: EntityWarm;
    }
  | {
      /** Its name in the list of the thing's views. */
      readonly label: string;
      /** Its sections, in their order. */
      readonly sections: readonly EntitySection[];
    };

/**
 * A map of views by key, in their order; the first is the thing's page. A key
 * is lower case, starts with a letter and holds only letters, digits and
 * hyphens: it names the view's route and its address.
 */
export type EntityViews = Readonly<Record<string, EntityView>>;

/** A view with its key, in the lens's order. */
export type EntityViewEntry = readonly [key: string, view: EntityView];

export type EntityLensOptions<
  TName extends string,
  TUrl extends string,
  TViews extends EntityViews,
> = {
  /** The name of the lens's list route; each view's route is `name:view`. */
  readonly name: TName;
  /** The list's address; a thing's views are at `url/:uri` and `url/:uri/view`. */
  readonly url: TUrl;
  /**
   * The class whose things the lens lists, by IRI or compact name. The
   * lens's first view is its home: a thing of the class, or of a subclass
   * without a home of its own, links to it.
   */
  readonly class: string;
  /** The lens's entry in the navigation. */
  readonly lens: Lens;
  /** The views of a thing; `{ facts: factsView }` when left out. */
  readonly views?: TViews;
};

/** Which page of the list the address asks for, by the graph's cursors. */
export type EntityListSearch = {
  /** The page after this cursor. */
  readonly after: string | undefined;
  /** The page before this cursor, when there is no `after`. */
  readonly before: string | undefined;
};

/** The routes of an entity lens: its list, and one route per view. */
export type EntityLensRoutes<
  TName extends string,
  TUrl extends string,
  TViews extends EntityViews,
> = {
  readonly [TKey in TName]: DataRouteDefinition<
    TUrl,
    StandardSchemaV1<unknown, EntityListSearch>,
    ReactElement
  >;
} & {
  readonly [TKey in Extract<
    keyof TViews,
    string
  > as `${TName}:${TKey}`]: DataRouteDefinition<
    `${TUrl}/:uri` | `${TUrl}/:uri/${TKey}`,
    undefined,
    ReactElement,
    readonly [AnyWrapper]
  >;
};

/** One thing in the list, as the collection holds it. */
export type EntityRow = {
  readonly uri: string;
  readonly label: string;
  readonly category: string;
  readonly status: string;
  readonly node: PrismCard_node$key & PrismChip_node$key;
};
