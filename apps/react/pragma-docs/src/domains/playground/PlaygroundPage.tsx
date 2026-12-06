/**
 * The layout-hypothesis playground: a disposable surface for rendering real
 * graph entities while the docsite's views are being designed. Nothing here is
 * a committed design — it exists so layout ideas can be tried against live
 * pragma data instead of lorem ipsum.
 */

import { Head } from "@canonical/react-head";
import type { ReactElement } from "react";
import { QueryBoundary } from "#lib/QueryBoundary";
import ComponentProbe from "./ComponentProbe.js";
import {
  componentProbeQueryNode,
  componentProbeVariables,
  PROBE_URI,
} from "./probeQuery.js";

export default function PlaygroundPage(): ReactElement {
  return (
    <section aria-labelledby="playground-title">
      <Head title="Playground" />
      <h1 id="playground-title">Playground</h1>
      <p>
        A real projection of the pragma graph: <code>ComponentProbe</code>{" "}
        issues a <code>useLazyLoadQuery</code> over HTTP to the standalone graph
        server (<code>src/server/graph.ts</code>, at the endpoint{" "}
        <code>VITE_GRAPHQL_URL</code> names) — the same endpoint GraphiQL
        serves.
      </p>
      {/*
        The route's warm fetches the probe's query, so the server renders it
        from its data; without a server answer the page renders the loading
        text, and the browser fetches after hydration.
      */}
      <QueryBoundary
        error={
          <p role="alert">
            The graph query failed. Is the dev backend up? Reload to retry.
          </p>
        }
        loading={<p>Loading the graph…</p>}
        query={componentProbeQueryNode}
        variables={componentProbeVariables()}
      >
        <ComponentProbe uri={PROBE_URI} />
      </QueryBoundary>
    </section>
  );
}
