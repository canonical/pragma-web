import { route } from "@canonical/router-core";
import { createElement } from "react";
import { HomeIcon } from "#lib/LensIcons";
import GuidePage from "./GuidePage.js";
import HomePage from "./HomePage.js";
import { warmLobby } from "./lobbyQuery.js";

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
    },
  }),
  guide: route({
    url: "/guides/:slug",
    content: GuidePage,
    meta: { lensOf: "guides" },
  }),
} as const;

export default routes;
