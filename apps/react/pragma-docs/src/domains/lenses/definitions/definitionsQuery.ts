/**
 * The Definitions lens's query contract (the `entityQuery.ts` sibling):
 * the compiled `DefinitionsExplorerQuery` operation plus the one variables
 * builder, shared by the route's `warm` and the explorer's hook —
 * byte-identical variables everywhere. Artifact-only imports: this module
 * rides the server's import chain; the tag lives in
 * `DefinitionsExplorer.tsx`.
 *
 * ONE entry serves BOTH routes (`/definitions` and `/definitions/:term`):
 * the term-less explorer runs the same operation with `hasTerm: false`
 * (and a degenerate empty `uri` — the schema's `uri` argument is
 * non-nullable, and `@include(if: $hasTerm)` keeps the lookup fields out
 * of the term-less execution entirely).
 */

import { warmQuery } from "@canonical/prism";
import type { NavigationContext } from "@canonical/router-core";
import type {
  DefinitionsExplorerQuery,
  DefinitionsExplorerQuery$variables,
} from "#relay/__generated__/DefinitionsExplorerQuery.graphql.js";
import definitionsExplorerQueryNode from "#relay/__generated__/DefinitionsExplorerQuery.graphql.js";

/** The compiled operation (full text under `params.text`, `id: null`). */
export { definitionsExplorerQueryNode };

/**
 * Read the optional `:term` param off a route match. `undefined` on
 * `/definitions` (no default term — the explorer with an empty
 * inspector); asserts the shape at the one boundary where params are
 * `unknown`-typed records.
 */
export const readTermParam = (
  params: Readonly<Record<string, unknown>>,
): string | undefined => {
  const term = params.term;
  if (term === undefined) return undefined;
  if (typeof term !== "string" || term.length === 0) {
    throw new Error(
      "definitions :term param must be a non-empty string when present",
    );
  }
  return term;
};

/**
 * The explorer's variables — one builder, so the server-executed
 * operation, the prefetch warm-up, and the component's store read use
 * identical values.
 */
export const definitionsExplorerVariables = (
  term: string | undefined,
): DefinitionsExplorerQuery$variables => ({
  uri: term ?? "",
  hasTerm: term !== undefined,
});

/**
 * The route's `warm`: fetches the query into the page's Relay environment
 * ahead of the page, and does nothing when the store already holds it.
 */
export const warmDefinitions = (
  params: Readonly<Record<string, unknown>>,
  _search: unknown,
  { context, signal }: NavigationContext,
): Promise<void> =>
  warmQuery<DefinitionsExplorerQuery>(
    context.environment,
    definitionsExplorerQueryNode,
    definitionsExplorerVariables(readTermParam(params)),
    {
      signal,
    },
  );
