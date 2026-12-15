import { route } from "@canonical/router-core";
import { createElement } from "react";
import { ComponentsIcon } from "#lib/LensIcons";
import { ComponentEntityPage } from "./ComponentEntityPage/index.js";
import { componentContents } from "./ComponentEntityPage/sections.js";
import { ComponentsCatalogPage } from "./ComponentsCatalogPage/index.js";
import { catalogSearchSchema } from "./catalogFilters.js";
import { warmComponentsCatalog } from "./catalogQuery.js";
import { CATALOG_VARIANTS } from "./catalogVariants.js";
import { warmComponentEntity } from "./entityQuery.js";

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
      variants: CATALOG_VARIANTS,
      lens: {
        label: "Components",
        order: 2,
        icon: createElement(ComponentsIcon),
        shortcut: "2",
      },
    },
  }),
  componentEntity: route({
    url: "/components/:uri",
    content: ComponentEntityPage,
    warm: warmComponentEntity,
    // The page's sections, which the side navigation lists under it.
    meta: { lensOf: "components", contents: componentContents },
  }),
} as const;

export default routes;
