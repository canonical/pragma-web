import { route } from "@canonical/router-core";
import { createElement } from "react";
import { makeLensContext } from "#lib/LensBreadcrumbs";
import { StandardsIcon } from "#lib/LensIcons";
import { StandardReadingPage } from "./StandardReadingPage/index.js";
import { StandardsPage } from "./StandardsPage/index.js";
import { warmStandardEntity } from "./standardEntityQuery.js";
import { warmStandardsIndex } from "./standardsIndexQuery.js";

/** The mode strip's breadcrumb trail: `Standards`, or `Standards / <uri>`. */
const StandardsContext = makeLensContext({
  lensLabel: "Standards",
  lensRouteName: "standards",
  paramKey: "uri",
});

/**
 * The Standards lens: the category-grouped index, and a reading page that
 * names the index as its lens.
 */
const routes = {
  standards: route({
    url: "/standards",
    content: StandardsPage,
    warm: warmStandardsIndex,
    meta: {
      lens: {
        label: "Standards",
        order: 4,
        icon: createElement(StandardsIcon),
        shortcut: "4",
      },
      strip: { Context: StandardsContext },
    },
  }),
  standardEntity: route({
    url: "/standards/:uri",
    content: StandardReadingPage,
    warm: warmStandardEntity,
    meta: { lensOf: "standards", strip: { Context: StandardsContext } },
  }),
} as const;

export default routes;
