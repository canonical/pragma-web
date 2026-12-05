// The stylesheet comes first, before every component import below. CSS is
// emitted in the order the bundler evaluates the modules that import it, so
// a component imported earlier would put its own rules — and its own
// `@layer` blocks — ahead of the design system's layer statement, and the
// layer order a browser applies is the one it reads first. Keeping this line
// at the top is what makes the built stylesheet deterministic.
import "../styles/index.css";
import { createBrowserAdapter, createRouter } from "@canonical/router-core";
import { hydrateRoot } from "react-dom/client";
import { i18nConfig } from "#i18n";
import { createEnvironment } from "#relay";
import { appRoutes, middleware, notFoundRoute } from "../routes.js";
import Shell from "../Shell.js";
import readInitialData from "./readInitialData.js";

// 1. What the server embedded in the page, or, without a server, what the
//    page itself knows.
const initial = readInitialData(window);

// 2. The page's Relay environment, answering first from the responses the
//    server captured, so the first render fetches nothing; the replay ends
//    on the first navigation.
const replay = new AbortController();
const environment = createEnvironment({
  graphqlUrl: initial.graphqlUrl,
  records: initial.relay?.records,
  replayUntil: replay.signal,
});

// 3. The router, resuming the server's match; each route's `warm` fetches
//    into the environment it gets as `context`.
const router = createRouter(appRoutes, {
  adapter: createBrowserAdapter(),
  middleware,
  notFound: notFoundRoute,
  hydratedState: initial.router,
  context: { environment },
});
router.subscribeToNavigation(() => replay.abort());

// 4. Hydrate the server's HTML with the tree the server rendered.
const container = document.getElementById("root");
if (!container) throw new Error('Root element "#root" not found');

hydrateRoot(
  container,
  <Shell
    environment={environment}
    router={router}
    locale={initial.locale ?? i18nConfig.defaultLocale}
    theme={initial.theme}
  />,
);
