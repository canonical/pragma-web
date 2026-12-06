import type { AnyRoute, RouteMap } from "@canonical/router-core";
import { useRouter } from "@canonical/router-react";
import { type ComponentType, useContext } from "react";
import { useFragment } from "react-relay";
import {
  type PrismClasses_node$key,
  prismClassesFragment,
} from "../graphql/index.js";
import type {
  ProjectionOverride,
  ProjectionViewProps,
} from "../Prism/index.js";
import { PrismContext } from "../Prism/index.js";
import findNearest from "./findNearest.js";
import orderClasses from "./orderClasses.js";
import readHomes from "./readHomes.js";
import type { Projection } from "./types.js";

/**
 * Find, along a thing's classes, the site's replacement for one projection
 * and the route that shows the thing. Both come from the nearest class that
 * has one, among the classes the graph serves with the thing.
 */
export default function useProjection<TKey extends keyof ProjectionOverride>(
  node: PrismClasses_node$key,
  key: TKey,
): Projection<ProjectionViewProps[TKey]> {
  const { uri, _meta } = useFragment(prismClassesFragment, node);
  const { overrides } = useContext(PrismContext);
  const router = useRouter<RouteMap, AnyRoute | undefined>();
  const homes = readHomes(router.routes);
  const chain = orderClasses(_meta.type);

  // The route table names each class once; the graph is what knows that an
  // IRI and a compact name are the same class.
  for (const { uri: classUri, curie } of chain) {
    const byIri = homes.get(classUri);
    const byName = homes.get(curie);

    if (byIri !== undefined && byName !== undefined && byIri !== byName) {
      throw new Error(
        `class "${curie}" is claimed by both "${byName}" and "${byIri}", once by its IRI`,
      );
    }
  }

  return {
    uri,
    Override: findNearest(chain, (name) => overrides[name]?.[key]) as
      | ComponentType<ProjectionViewProps[TKey]>
      | undefined,
    home: findNearest(chain, (name) => homes.get(name)),
  };
}
