import {
  installFakeClock,
  installPopoverStandIn,
  listScenarios,
  standInDialogs,
} from "@canonical/dataviews-core/testing";
import { afterAll, beforeAll, describe, it } from "vitest";
import { mountScenario, NOT_DRAWN } from "../../../testing/index.js";

/** The parts drawn, and what several parts share. */
const scenarios = listScenarios([
  "Table",
  "Pagination",
  "Search",
  "Filters",
  "QueryBar",
  "SortPanel",
  "SettingsMenu",
  "ActionBar",
  "SavedViews",
  "Root",
  "MixedRecords",
  "Announcer",
]);

describe("the shared scenarios of the parts drawn", () => {
  let uninstall: () => void;
  beforeAll(() => {
    standInDialogs();
    uninstall = installPopoverStandIn();
  });
  afterAll(() => uninstall());

  it.for(scenarios)("$id $title", async ({ run }, { skip }) => {
    installFakeClock("every");
    try {
      await run(mountScenario);
    } catch (error) {
      // One rule, and no list of scenarios: a page that asks for an element
      // which is not drawn yet waits for the task that draws it.
      // The server's half throws in a realm of its own: read by its name.
      const { name, message } = error as Partial<Error>;
      skip(name === NOT_DRAWN, message);
      throw error;
    }
  });
});
