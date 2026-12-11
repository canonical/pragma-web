import { warmQuery } from "@canonical/prism";
import { route } from "@canonical/router-core";
import type { ComponentProbeQuery } from "#relay/__generated__/ComponentProbeQuery.graphql.js";
import PlaygroundPage from "./PlaygroundPage.js";
import {
  componentProbeQueryNode,
  componentProbeVariables,
} from "./probeQuery.js";

const routes = {
  playground: route({
    url: "/playground",
    content: PlaygroundPage,
    // The probe's query is fetched ahead, so the server renders the page with
    // its data and the browser's first render fetches nothing.
    warm: (_params, _search, { context, signal }) =>
      warmQuery<ComponentProbeQuery>(
        context.environment,
        componentProbeQueryNode,
        componentProbeVariables(),
        { signal },
      ),
  }),
} as const;

export default routes;
