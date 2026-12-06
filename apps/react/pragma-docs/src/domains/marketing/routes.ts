import { route } from "@canonical/router-core";
import { createElement } from "react";
import { makeLensContext } from "#lib/LensBreadcrumbs";
import { HomeIcon } from "#lib/LensIcons";
import GuidePage from "./GuidePage.js";
import HomePage from "./HomePage.js";
import { warmLobby } from "./lobbyQuery.js";

/** The mode strip's breadcrumb trail: the single `Home` crumb. */
const HomeContext = makeLensContext({
  lensLabel: "Home",
  lensRouteName: "home",
});

/**
 * The lobby, which is the Home lens, and the guide reading page, an
 * authored page of the Guides lens.
 */
const routes = {
  home: route({
    url: "/",
    content: HomePage,
    warm: warmLobby,
    meta: {
      lens: {
        label: "Home",
        order: 1,
        icon: createElement(HomeIcon),
        shortcut: "1",
      },
      strip: { Context: HomeContext },
    },
  }),
  guide: route({
    url: "/guides/:slug",
    content: GuidePage,
    meta: { lensOf: "guides" },
  }),
} as const;

export default routes;
