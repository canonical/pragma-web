import { group, route, wrapper } from "@canonical/router-core";
import type { ReactElement, ReactNode } from "react";
import {
  type PrismDefinitionsQuery,
  type PrismTermQuery,
  prismDefinitionsQuery,
  prismTermQuery,
} from "../graphql/index.js";
import { readEnvironment, warmFound, warmQuery } from "../warmQuery/index.js";
import {
  DefinitionsFrame,
  DefinitionsHome,
  DefinitionsOverview,
  TermPage,
} from "./common/index.js";
import type { DefinitionsLensOptions, DefinitionsLensRoutes } from "./types.js";

/** Whether the term query names a class or a property. */
const isTerm = ({
  ontologyClass,
  ontologyProperty,
}: PrismTermQuery["response"]): boolean =>
  ontologyClass != null || ontologyProperty != null;

/**
 * The routes of the Definitions lens, over the ontologies the graph has
 * loaded: its list route, `name` at `url`, with `meta.lens`; a term's page,
 * `name:term` at `url/:term`, a class or a property by its compact name or
 * IRI, answering 404 when the graph has neither; and the overview,
 * `name:overview` at `url/overview`, every class on a React Flow canvas. The
 * list and a term share a router wrapper that draws the tree of terms, so it
 * stays mounted as the reader moves. React Flow is loaded by the overview
 * only, in the browser: a site that has this lens installs `@xyflow/react`.
 */
export default function definitionsLens<
  const TName extends string,
  const TUrl extends string,
>({
  name,
  url,
  lens,
}: DefinitionsLensOptions<TName, TUrl>): DefinitionsLensRoutes<TName, TUrl> {
  // The routes are built over plain strings; their types are restated below.
  const base: string = url;
  const warmDefinitions = (context: unknown, signal: AbortSignal) =>
    warmQuery<PrismDefinitionsQuery>(
      readEnvironment(context),
      prismDefinitionsQuery,
      {},
      { signal },
    );

  const frame = wrapper<ReactElement>({
    id: `prism-definitions:${name}`,
    component: ({ children }: { readonly children: ReactNode }) => (
      <DefinitionsFrame name={name}>{children}</DefinitionsFrame>
    ),
    warm: (_params, { context, signal }) => warmDefinitions(context, signal),
  });

  const routes = {
    ...group(frame, {
      [name]: route({
        url: base,
        content: () => <DefinitionsHome label={lens.label} name={name} />,
        meta: { lens },
      }),
      [`${name}:term`]: route({
        url: `${base}/:term`,
        content: ({ params }) => (
          <TermPage name={name} term={String(params.term)} />
        ),
        warm: (params, _search, { context, signal }) =>
          warmFound<PrismTermQuery>(
            readEnvironment(context),
            prismTermQuery,
            { term: String(params.term) },
            isTerm,
            { signal },
          ),
        meta: { lensOf: name },
      }),
    }),
    [`${name}:overview`]: route({
      url: `${base}/overview`,
      content: () => <DefinitionsOverview label={lens.label} name={name} />,
      // The canvas is drawn in the browser, from what the server sends.
      warm: (_params, _search, { context, signal }) =>
        warmDefinitions(context, signal),
      meta: { lensOf: name },
    }),
  };

  // The keys are built from `name`, which TypeScript cannot follow through
  // computed properties.
  return routes as unknown as DefinitionsLensRoutes<TName, TUrl>;
}
