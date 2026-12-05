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
    // nothing the store already holds.
    warm: async (_params, _search, { context }) => {
      await fetchQuery(
        context.environment,
        productListQuery,
        { count: PAGE_SIZE },
        { fetchPolicy: "store-or-network" },
      ).toPromise();
    },
    content: CatalogPage,
  }),
} as const;

export default routes;
