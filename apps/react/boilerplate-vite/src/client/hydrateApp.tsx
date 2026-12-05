import { createEnvironment } from "@canonical/react-ssr/relay";
import { createBrowserAdapter, createRouter } from "@canonical/router-core";
import { hydrateRoot, type Root } from "react-dom/client";
import { i18nConfig } from "#i18n";
import { fetchLocally } from "#relay";
import { appRoutes, middleware, notFoundRoute } from "../routes.js";
import Shell from "../Shell.js";
import type { InitialData } from "../types.js";

/**
 * Hydrate the application over the server's HTML in `container`.
 *
 * Everything it needs comes in `initial`, so it reads nothing from the page:
 * the Relay store starts from the server's records and the router from its
 * state, and the first render matches the server's without fetching again.
 * The router gets the environment as `context`, so each route's `warm`
 * fetches into the store the page reads.
 *
 * @param container - The element the server rendered the application into.
 * @param initial - What the server embedded in the page.
 * @returns The React root.
 */
export default function hydrateApp(
  container: Element,
  initial: InitialData,
): Root {
  const records = initial.relay?.records;
  const environment = createEnvironment(
    initial.graphqlUrl
      ? { graphqlUrl: initial.graphqlUrl, records }
      : { fetchFunction: fetchLocally, records },
  );
  const router = createRouter(appRoutes, {
    adapter: createBrowserAdapter(),
    middleware,
    notFound: notFoundRoute,
    hydratedState: initial.router,
    context: { environment },
  });

  return hydrateRoot(
    container,
    <Shell
      environment={environment}
      router={router}
      locale={initial.locale ?? i18nConfig.defaultLocale}
      theme={initial.theme}
    />,
  );
}
