/**
 * The v1 lens routes that have no views yet — honest minimal stubs
 * (P-4.1). Each states what lands on its canvas and which P-item builds
 * it; the shell frame around them is the finished product. Home keeps its
 * existing page (`#domains/marketing`); `/guides/:slug` (the reading
 * detail) already exists there too and stays. Components graduated to its
 * real views (`#domains/components`, P-5) and left this file; Definitions
 * graduated to the explorer triptych (`./definitions`, P-5) and left too;
 * Standards graduated to the reading views (`./standards`, P-5) and left
 * as well.
 *
 * None of these declares `meta.strip`: a stub has no controls or status
 * to claim, so the mode strip renders its empty band.
 *
 * `guides` declares its `meta.lens`: a stub is still a lens in the
 * navigation, with its label, icon and shortcut.
 */

import { route } from "@canonical/router-core";
import { GuidesIcon } from "#lib/LensIcons";
import LensPlaceholder from "./LensPlaceholder.js";

const routes = {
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
