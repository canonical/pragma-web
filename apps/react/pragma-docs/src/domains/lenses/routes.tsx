/**
 * The lenses the engine draws for the site, and the ones with no view yet.
 *
 * Definitions is the engine's lens over the ontologies the graph has loaded:
 * the tree of terms, a term's inspector and neighbourhood, and the overview
 * of every class. Guides is a stub that says what will land on it; it is
 * still a lens in the navigation, with its label, icon and shortcut.
 */

import { definitionsLens } from "@canonical/prism/definitions";
import { route } from "@canonical/router-core";
import { DefinitionsIcon, GuidesIcon } from "#lib/LensIcons";
import LensPlaceholder from "./LensPlaceholder.js";

const routes = {
  ...definitionsLens({
    name: "definitions",
    url: "/definitions",
    lens: {
      label: "Definitions",
      order: 3,
      icon: <DefinitionsIcon />,
      shortcut: "3",
    },
  }),
  guides: route({
    url: "/guides",
    meta: {
      lens: { label: "Guides", order: 6, icon: <GuidesIcon />, shortcut: "6" },
    },
    content: () => (
      <LensPlaceholder
        builtBy="P-5 (reading views)"
        lands="Long-form reading: foundations, setup, the analog map — prose that references entities through chips."
        title="Guides"
      />
    ),
  }),
} as const;

export default routes;
