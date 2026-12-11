/**
 * The catalog route's query contract (the `entityQuery.ts` sibling): the
 * compiled `ComponentsCatalogQuery` operation plus the one variables
 * builder, shared by the route's `warm` and the page's hook. Artifact-only imports — this module rides the
 * server's import chain; the tag lives in
 * `ComponentsCatalogPage.tsx`.
 */

import { warmQuery } from "@canonical/prism";
import type { NavigationContext } from "@canonical/router-core";
import type {
  ComponentsCatalogQuery,
  ComponentsCatalogQuery$variables,
} from "#relay/__generated__/ComponentsCatalogQuery.graphql.js";
import componentsCatalogQueryNode from "#relay/__generated__/ComponentsCatalogQuery.graphql.js";

/**
 * One page of the catalog connection — the schema's hard per-page maximum
 * (ke-graphql MAX_PAGE_SIZE, not configurable; asking for more silently
 * clamps). The live graph carries slightly more components than one page,
 * so the view pairs this with an explicit "Load more" (ruling R1). NEVER
 * a hardcoded total: the graph moved 111→108 during planning alone.
 */
export const CATALOG_PAGE_SIZE = 100;

/** The compiled operation (full text under `params.text`, `id: null`). */
export { componentsCatalogQueryNode };

/**
 * The catalog page's variables — a degenerate constant builder (the route
 * has no params and no search schema; filters are ruled out for v1, R2).
 */
export const componentsCatalogVariables =
  (): ComponentsCatalogQuery$variables => ({
    count: CATALOG_PAGE_SIZE,
    cursor: null,
  });

/**
 * The route's `warm`: fetches the query into the page's Relay environment
 * ahead of the page, and does nothing when the store already holds it.
 */
export const warmComponentsCatalog = (
  _params: Readonly<Record<string, unknown>>,
  _search: unknown,
  { context, signal }: NavigationContext,
): Promise<void> =>
  warmQuery<ComponentsCatalogQuery>(
    context.environment,
    componentsCatalogQueryNode,
    componentsCatalogVariables(),
    {
      signal,
    },
  );
