import { route } from "@canonical/router-core";
import {
  ComponentsIcon,
  DefinitionsIcon,
  GuidesIcon,
  HomeIcon,
  JourneysIcon,
  StandardsIcon,
} from "#lib/LensIcons";
import type { LENSES } from "./constants.js";

const empty = () => null;

/**
 * Bare routes under the names the navigation links, for stories: every lens
 * with its `meta.lens`, and the search, playground and account pages. A name
 * missing here fails to compile, through the `satisfies` below.
 */
export const storyRoutes = {
  home: route({
    url: "/",
    content: empty,
    meta: { lens: { label: "Home", icon: HomeIcon, shortcut: "1" } },
  }),
  components: route({
    url: "/components",
    content: empty,
    meta: {
      lens: { label: "Components", icon: ComponentsIcon, shortcut: "2" },
    },
  }),
  definitions: route({
    url: "/definitions",
    content: empty,
    meta: {
      lens: { label: "Definitions", icon: DefinitionsIcon, shortcut: "3" },
    },
  }),
  standards: route({
    url: "/standards",
    content: empty,
    meta: { lens: { label: "Standards", icon: StandardsIcon, shortcut: "4" } },
  }),
  journeys: route({
    url: "/journeys",
    content: empty,
    meta: { lens: { label: "Journeys", icon: JourneysIcon, shortcut: "5" } },
  }),
  guides: route({
    url: "/guides",
    content: empty,
    meta: { lens: { label: "Guides", icon: GuidesIcon, shortcut: "6" } },
  }),
  search: route({ url: "/search", content: empty }),
  playground: route({ url: "/playground", content: empty }),
  account: route({ url: "/account", content: empty }),
} as const satisfies Record<
  (typeof LENSES)[number] | "search" | "playground" | "account",
  unknown
>;
