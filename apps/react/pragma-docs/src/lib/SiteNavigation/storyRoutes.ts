import { route } from "@canonical/router-core";
import { createElement } from "react";
import {
  ComponentsIcon,
  DefinitionsIcon,
  GuidesIcon,
  HomeIcon,
  JourneysIcon,
  StandardsIcon,
} from "#lib/LensIcons";

const empty = () => null;

/**
 * Bare routes under the names the navigation links, for stories: every lens
 * with its `meta.lens`, and the search, playground and account pages.
 */
export const storyRoutes = {
  home: route({
    url: "/",
    content: empty,
    meta: {
      lens: {
        label: "Home",
        order: 1,
        icon: createElement(HomeIcon),
        shortcut: "1",
      },
    },
  }),
  components: route({
    url: "/components",
    content: empty,
    meta: {
      lens: {
        label: "Components",
        order: 2,
        icon: createElement(ComponentsIcon),
        shortcut: "2",
      },
    },
  }),
  definitions: route({
    url: "/definitions",
    content: empty,
    meta: {
      lens: {
        label: "Definitions",
        order: 3,
        icon: createElement(DefinitionsIcon),
        shortcut: "3",
      },
    },
  }),
  standards: route({
    url: "/standards",
    content: empty,
    meta: {
      lens: {
        label: "Standards",
        order: 4,
        icon: createElement(StandardsIcon),
        shortcut: "4",
      },
    },
  }),
  journeys: route({
    url: "/journeys",
    content: empty,
    meta: {
      lens: {
        label: "Journeys",
        order: 5,
        icon: createElement(JourneysIcon),
        shortcut: "5",
      },
    },
  }),
  guides: route({
    url: "/guides",
    content: empty,
    meta: {
      lens: {
        label: "Guides",
        order: 6,
        icon: createElement(GuidesIcon),
        shortcut: "6",
      },
    },
  }),
  search: route({ url: "/search", content: empty }),
  playground: route({ url: "/playground", content: empty }),
  account: route({ url: "/account", content: empty }),
} as const;
