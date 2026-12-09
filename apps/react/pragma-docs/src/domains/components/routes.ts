import { route } from "@canonical/router-core";
import { createElement } from "react";
import { makeLensContext } from "#lib/LensBreadcrumbs";
import { ComponentsIcon } from "#lib/LensIcons";
import { ComponentEntityPage } from "./ComponentEntityPage/index.js";
import { ComponentsCatalogPage } from "./ComponentsCatalogPage/index.js";
import { catalogSearchSchema } from "./catalogFilters.js";
import { warmComponentsCatalog } from "./catalogQuery.js";
import { warmComponentEntity } from "./entityQuery.js";

/**
 * The mode strip's breadcrumb trail: `Components` on the catalog,
 * `Components / <uri>` on an entity page, read from the `:uri` param.
 */
const ComponentsContext = makeLensContext({
  lensLabel: "Components",
  lensRouteName: "components",
  paramKey: "uri",
});

/**
 * The Components lens: the catalog, and an entity page that names the
 * catalog as its lens. Each route's `warm` fetches its page's query.
 */
const routes = {
  components: route({
    url: "/components",
    // `?filters=chips|tabs` and `?tier=<slug>`, normalised, never rejected.
    search: catalogSearchSchema,
    content: ComponentsCatalogPage,
    warm: warmComponentsCatalog,
    meta: {
      lens: {
        label: "Components",
        order: 2,
        icon: createElement(ComponentsIcon),
        shortcut: "2",
      },
      strip: { Context: ComponentsContext },
    },
  }),
  componentEntity: route({
    url: "/components/:uri",
    content: ComponentEntityPage,
    warm: warmComponentEntity,
    meta: { lensOf: "components", strip: { Context: ComponentsContext } },
  }),
} as const;

export default routes;
