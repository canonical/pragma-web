import { route } from "@canonical/router-core";
import { JourneysIcon } from "#lib/LensIcons";
import { JourneysPage } from "./JourneysPage/index.js";
import { warmJourneys } from "./journeysQuery.js";
import { journeysStripSlots } from "./stripSlots.js";

/**
 * The Journeys add-on's routes: the explorer, and the same explorer with a
 * job selected, which names the explorer as its lens. Both claim the mode
 * strip's breadcrumbs, view switch and status.
 */
const routes = {
  journeys: route({
    url: "/journeys",
    content: JourneysPage,
    warm: warmJourneys,
    meta: {
      lens: { label: "Journeys", icon: JourneysIcon, shortcut: "5" },
      strip: journeysStripSlots,
    },
  }),
  journeysJob: route({
    url: "/journeys/:job",
    content: JourneysPage,
    warm: warmJourneys,
    meta: { lensOf: "journeys", strip: journeysStripSlots },
  }),
} as const;

export default routes;
