// The stylesheet comes first, before every component import below: CSS is
// emitted in the order the bundler evaluates the modules that import it, and
// the layer order a browser applies is the one it reads first.
import "../styles/index.css";
import type { PageData } from "@canonical/prism";
import { INITIAL_DATA_KEY } from "@canonical/react-ssr/renderer/constants";
import { createBrowserAdapter, createRouter } from "@canonical/router-core";
import { hydrateRoot } from "react-dom/client";
import { createEnvironment } from "#relay";
import { appRoutes, middleware, notFoundRoute } from "../routes.js";
import Shell from "../Shell.js";

// 1. What the server embedded in the page. The client-only `dev` and
//    `preview` scripts render no page on the server, so there is none.
const page = (window as unknown as Record<string, PageData | undefined>)[
  INITIAL_DATA_KEY
];

// 2. The page's Relay environment, holding the records the server fetched,
//    so the first render fetches nothing.
const environment = createEnvironment({ records: page?.records });

// 3. The router, resuming the server's match; each route's `warm` fetches
//    into the environment it gets as `context`.
const router = createRouter(appRoutes, {
  adapter: createBrowserAdapter(),
  middleware,
  notFound: notFoundRoute,
  hydratedState: page?.router,
  context: { environment },
});

// 4. Hydrate the server's HTML with the tree the server rendered.
const container = document.getElementById("root");
if (!container) throw new Error('Root element "#root" not found');

hydrateRoot(container, <Shell environment={environment} router={router} />);
