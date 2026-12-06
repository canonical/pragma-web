import { route } from "@canonical/router-core";
import { createElement } from "react";
import { DefinitionsIcon } from "#lib/LensIcons";
import { DefinitionsPage } from "./DefinitionsPage/index.js";
import { warmDefinitions } from "./definitionsQuery.js";
import { definitionsStripSlots } from "./stripSlots.js";

/**
 * The Definitions lens: the explorer, and the same explorer with a term
 * selected, which names the explorer as its lens. Both claim the mode
 * strip's breadcrumbs, filters and status.
 */
const routes = {
  definitions: route({
    url: "/definitions",
    content: DefinitionsPage,
    warm: warmDefinitions,
    meta: {
      lens: {
        label: "Definitions",
        order: 3,
        icon: createElement(DefinitionsIcon),
        shortcut: "3",
      },
      strip: definitionsStripSlots,
    },
  }),
  definitionsTerm: route({
    url: "/definitions/:term",
    content: DefinitionsPage,
    warm: warmDefinitions,
    meta: { lensOf: "definitions", strip: definitionsStripSlots },
  }),
} as const;

export default routes;
