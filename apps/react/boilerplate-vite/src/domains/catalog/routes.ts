import { route } from "@canonical/router-core";
import { fetchQuery } from "react-relay";
import CatalogPage from "./CatalogPage.js";
import { PAGE_SIZE, productListQuery } from "./ProductList.js";

const routes = {
  catalog: route({
    url: "/catalog",
    // The catalog's data, fetched into the store the page renders from. In
    // the browser the router runs this without waiting, on navigation and on
    // hover; on the server `warmRoute` waits for it before rendering, and the
    // records reach the browser with the page. `store-or-network` fetches
    // nothing the store already holds. When `signal` aborts (the navigation
    // moved on, or the server stopped waiting) the subscription ends, which
    // cancels the request.
    warm: (_params, _search, { signal, context }) =>
      new Promise<void>((resolve, reject) => {
        if (signal.aborted) {
          resolve();
          return;
        }

        let subscription: { unsubscribe(): void } | undefined;
        const stop = () => {
          subscription?.unsubscribe();
          resolve();
        };

        // Listen first: a query the store already holds completes during
        // subscribe, and its completion must remove the listener.
        signal.addEventListener("abort", stop, { once: true });
        subscription = fetchQuery(
          context.environment,
          productListQuery,
          { count: PAGE_SIZE },
          { fetchPolicy: "store-or-network" },
        ).subscribe({
          complete: () => {
            signal.removeEventListener("abort", stop);
            resolve();
          },
          error: (error: Error) => {
            signal.removeEventListener("abort", stop);
            reject(error);
          },
        });
      }),
    content: CatalogPage,
  }),
} as const;

export default routes;
