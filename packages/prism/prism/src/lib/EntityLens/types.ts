import type {
  AnyWrapper,
  DataRouteDefinition,
} from "@canonical/router-core";
import type { ComponentType, ReactElement, ReactNode } from "react";
import type { Environment } from "relay-runtime";
import type { PrismCard_node$key, PrismChip_node$key } from "../graphql/index.js";
import type { Lens } from "../lens/index.js";

/** What a view of a thing, or a section of one, receives: the thing's IRI. */
export interface EntityViewProps {
  readonly uri: string;
}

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
export interface EntitySection {
  /** Its id, unique in its view: the anchor of its heading. */
  readonly id: string;
  /** Its heading. */
  readonly heading: string;
  /** What it draws. */
  readonly content: ComponentType<EntityViewProps>;
  readonly warm?: EntityWarm;
}

/**
 * One view of a thing: a route of its own beside the thing's other views,
 * under the header they share. It draws either one component or a list of
 * sections.
 */
export type EntityView =
  | {
      /** Its name in the list of the thing's views. */
      readonly label: string;
      readonly content: ComponentType<EntityViewProps>;
      readonly warm?: EntityWarm;
    }
  | {
      readonly label: string;
      readonly sections: readonly EntitySection[];
    };

/** A map of views by key; the first is the thing's page. */
export type EntityViews = Readonly<Record<string, EntityView>>;

export interface EntityLensOptions<
  TName extends string,
  TUrl extends string,
  TViews extends EntityViews,
> {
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
}

/** The routes of an entity lens: its list, and one route per view. */
export type EntityLensRoutes<
  TName extends string,
  TUrl extends string,
  TViews extends EntityViews,
> = {
  readonly [TKey in TName]: DataRouteDefinition<
    TUrl,
    undefined,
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
export interface EntityRow {
  readonly uri: string;
  readonly label: string;
  readonly category: string;
  readonly status: string;
  readonly node: PrismCard_node$key & PrismChip_node$key;
}

export interface EntityListProps {
  /** The lens's label, the list's heading. */
  readonly label: string;
  /** The class whose things are listed. */
  readonly classId: string;
}

export interface EntityItemProps {
  /** The lens's list route, whose views are named `name:view`. */
  readonly name: string;
  /** The views, in their order, by key. */
  readonly views: readonly (readonly [string, EntityView])[];
  /** The view on show. */
  readonly children: ReactNode;
}
