import { group, route, wrapper } from "@canonical/router-core";
import type { ReactElement, ReactNode } from "react";
import { readEnvironment } from "../Answer/index.js";
import {
  type PrismDefinitionsQuery,
  type PrismTermQuery,
  prismDefinitionsQuery,
  prismTermQuery,
} from "../graphql/index.js";
import { warmQuery } from "../warmQuery/index.js";
import DefinitionsFrame from "./DefinitionsFrame.js";
import DefinitionsHome from "./DefinitionsHome.js";
import DefinitionsOverview from "./DefinitionsOverview.js";
import TermPage from "./TermPage.js";
import type { DefinitionsLensOptions, DefinitionsLensRoutes } from "./types.js";

/**
 * The routes of the Definitions lens, over the ontologies the graph has
 * loaded: its list route, `name` at `url`, with `meta.lens`; a term's page,
 * `name:term` at `url/:term`, a class or a property by its compact name or
 * IRI; and the overview, `name:overview` at `url/overview`, every class on a
 * React Flow canvas. The list and a term share a router wrapper that draws
 * the tree of terms, so it stays mounted as the reader moves. React Flow is
 * loaded by the overview only, in the browser: a site that has this lens
 * installs `@xyflow/react`.
 */
export default function definitionsLens<
  const TName extends string,
  const TUrl extends string,
>({
  name,
  url,
  lens,
}: DefinitionsLensOptions<TName, TUrl>): DefinitionsLensRoutes<TName, TUrl> {
  const frame = wrapper<ReactElement>({
    id: `prism-definitions:${name}`,
    component: ({ children }: { readonly children: ReactNode }) => (
      <DefinitionsFrame name={name}>{children}</DefinitionsFrame>
    ),
    warm: (_params, { context, signal }) =>
      warmQuery<PrismDefinitionsQuery>(
        readEnvironment(context),
        prismDefinitionsQuery,
        {},
        { signal },
      ),
  });

  const routes = {
    ...group(frame, {
      [name]: route({
        url,
        content: () => <DefinitionsHome label={lens.label} name={name} />,
        meta: { lens },
      }),
      [`${name}:term`]: route({
        url: `${url}/:term`,
        content: ({ params }: { readonly params: { readonly term: string } }) => (
          <TermPage name={name} term={params.term} />
        ),
        warm: (params, _search, { context, signal }) =>
          warmQuery<PrismTermQuery>(
            readEnvironment(context),
            prismTermQuery,
            { term: String(params.term) },
            { signal },
          ),
        meta: { lensOf: name },
      }),
    }),
    [`${name}:overview`]: route({
      url: `${url}/overview`,
      content: () => <DefinitionsOverview label={lens.label} name={name} />,
      meta: { lensOf: name },
    }),
  };

  // The keys are built from `name`, which TypeScript cannot follow through
  // computed properties.
  return routes as unknown as DefinitionsLensRoutes<TName, TUrl>;
}
