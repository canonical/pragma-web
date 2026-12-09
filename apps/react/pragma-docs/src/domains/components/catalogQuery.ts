/**
 * The catalog route's query contract (the `entityQuery.ts` sibling): the
 * compiled `ComponentsCatalogQuery` operation plus the one variables
 * builder, shared by the route's `warm` and the page's hook. Artifact-only imports — this module rides the
 * server's import chain; the tag lives in
 * `ComponentsCatalogPage.tsx`.
 */

import { warmQuery } from "@canonical/prism";
import type { NavigationContext } from "@canonical/router-core";
import {
  createOperationDescriptor,
  type Environment,
  getRequest,
  getSelector,
} from "relay-runtime";
import type { CatalogList_query$data } from "#relay/__generated__/CatalogList_query.graphql.js";
import catalogListFragmentNode from "#relay/__generated__/CatalogList_query.graphql.js";
import type { CatalogListPaginationQuery } from "#relay/__generated__/CatalogListPaginationQuery.graphql.js";
import catalogListPaginationQueryNode from "#relay/__generated__/CatalogListPaginationQuery.graphql.js";
import type {
  ComponentsCatalogQuery,
  ComponentsCatalogQuery$variables,
} from "#relay/__generated__/ComponentsCatalogQuery.graphql.js";
import componentsCatalogQueryNode from "#relay/__generated__/ComponentsCatalogQuery.graphql.js";

/**
 * One page of the catalog connection — the schema's hard per-page maximum
 * (ke-graphql MAX_PAGE_SIZE, not configurable; asking for more silently
 * clamps). The live graph carries more components than one page, and the
 * tier filter is only honest over all of them, so the route's `warm` and
 * the list both read on until the connection has no next page. NEVER a
 * hardcoded total: the graph moved 111→108 during planning alone.
 */
export const CATALOG_PAGE_SIZE = 100;

/**
 * A ceiling on the pages one warm reads, so a graph that never reports its
 * last page cannot keep a request open forever. Far above the live graph
 * (two pages); the list's own loader finishes anything left.
 */
export const CATALOG_MAX_PAGES = 20;

/** The compiled operation (full text under `params.text`, `id: null`). */
export { componentsCatalogQueryNode };

/**
 * The catalog page's variables — a degenerate constant builder: the tier
 * filter is applied in the view over the whole connection (the schema has
 * no tier argument on `components`), so the query never varies.
 */
export const componentsCatalogVariables =
  (): ComponentsCatalogQuery$variables => ({
    count: CATALOG_PAGE_SIZE,
    cursor: null,
  });

/**
 * The catalog connection's page info as the store holds it now, read through
 * the list's own fragment — `undefined` until the first page is in.
 */
const readCatalogPageInfo = (
  environment: Environment,
): CatalogList_query$data["components"]["pageInfo"] | undefined => {
  const operation = createOperationDescriptor(
    getRequest(componentsCatalogQueryNode),
    componentsCatalogVariables(),
  );
  const root = environment.lookup(operation.fragment);
  if (root.isMissingData || root.data == null) return undefined;
  const selector = getSelector(catalogListFragmentNode, root.data);
  if (selector == null || selector.kind !== "SingularReaderSelector") {
    return undefined;
  }
  const list = environment.lookup(selector);
  return (list.data as CatalogList_query$data | null)?.components.pageInfo;
};

/**
 * The route's `warm`: fetches the first page into the page's Relay
 * environment, then each next page through the list's own pagination query
 * (its `@connection` handler appends the edges), until the connection has no
 * next page. The server waits for it, so the server render — and the first
 * client render that hydrates from the same store — holds every component.
 * Each step does nothing when the store already holds it.
 */
export const warmComponentsCatalog = async (
  _params: Readonly<Record<string, unknown>>,
  _search: unknown,
  { context, signal }: NavigationContext,
): Promise<void> => {
  const { environment } = context;
  await warmQuery<ComponentsCatalogQuery>(
    environment,
    componentsCatalogQueryNode,
    componentsCatalogVariables(),
    { signal },
  );
  for (let page = 1; page < CATALOG_MAX_PAGES; page += 1) {
    if (signal?.aborted) return;
    const pageInfo = readCatalogPageInfo(environment);
    if (!pageInfo?.hasNextPage || pageInfo.endCursor == null) return;
    await warmQuery<CatalogListPaginationQuery>(
      environment,
      catalogListPaginationQueryNode,
      { count: CATALOG_PAGE_SIZE, cursor: pageInfo.endCursor },
      { signal },
    );
  }
};
