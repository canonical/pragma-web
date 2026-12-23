import {
  installFakeClock,
  installPopoverStandIn,
  listScenarios,
} from "@canonical/dataviews-core/testing";
import { afterAll, beforeAll, describe, it } from "vitest";
import mountScenario from "./mountScenario.js";

/** Not drawn: the search, the action bar and the query bar's narrow form. */
const drawn = listScenarios([
  "Table",
  "Pagination",
  "SettingsMenu",
  "QueryBar",
  "Filters",
  "SortPanel",
  "SavedViews",
  "Root",
  "MixedRecords",
  "Announcer",
]).filter(
  ({ id }) => !id.startsWith("BAR.NARROW"),
);

describe("the parts drawn", () => {
  let uninstall: () => void;
  beforeAll(() => {
    uninstall = installPopoverStandIn();
  });
  afterAll(() => uninstall());

  it.each(drawn)(
    "$id $title",
    async ({ run }) => {
      installFakeClock("every");
      await run(mountScenario);
    },
  );
});
