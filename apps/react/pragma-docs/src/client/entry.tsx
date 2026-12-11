// The stylesheet comes first, before every component import below: CSS is
// emitted in the order the bundler evaluates the modules that import it, and
// the layer order a browser applies is the one it reads first.
import "../styles/index.css";
import { createBrowserAdapter, createRouter } from "@canonical/router-core";
import { hydrateRoot } from "react-dom/client";
import { commitServerAnswers, createEnvironment } from "#relay";
import { appRoutes, notFoundRoute } from "../routes.js";
import Shell from "../Shell.js";
import isRoutable from "./isRoutable.js";
import readPageData from "./readPageData.js";

// 1. What the server embedded in the page, if it rendered one.
const page = readPageData(window);

// 2. The page's Relay environment, answering first from the answers the
//    server captured, so the first render fetches nothing; the replay ends
//    on the first navigation.
const replay = new AbortController();
const environment = createEnvironment({
  records: page?.data?.records,
  replayUntil: replay.signal,
});
const context = { environment };

// 3. Every answer the server rendered from, in the store before the page
//    hydrates: the router does not run the route's `warm` on hydration, so
//    without them the first render would read less than the server's did
//    (only a list's first page, say) and differ from its HTML.
commitServerAnswers(environment, page?.data?.records ?? [], {
  releaseOn: replay.signal,
});

// An address that does not decode cannot be routed in the browser either:
// the not-found page the server rendered for it stays as it is, without
// scripts.
if (isRoutable(window.location.pathname)) start();

function start(): void {
  // 4. The router, resuming the server's match; each route's `warm` fetches
  //    into the environment it gets as `context`.
  const router = createRouter(appRoutes, {
    adapter: createBrowserAdapter(),
    notFound: notFoundRoute,
    hydratedState: page?.router,
    context,
  });
  router.subscribeToNavigation(() => replay.abort());

  // 5. Hydrate the server's HTML with the tree the server rendered. Prism's
  //    server document renders the shell as the second child of <html>, and
  //    React derives `useId` values from that position: hydrating the shell
  //    in the same place keeps ids (such as the navigation's) equal on both
  //    sides.
  const container = document.getElementById("root");
  if (!container) throw new Error('Root element "#root" not found');

  hydrateRoot(container, [
    null,
    <Shell context={context} key="shell" router={router} />,
  ]);
}
