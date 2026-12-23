import {
  installFakeClock,
  installPopoverStandIn,
  installResizeObserverStandIn,
  listScenarios,
} from "@canonical/dataviews-core/testing";
import { afterAll, beforeAll, describe, it } from "vitest";
import createMount from "./mountScenario.js";

/** What this trial draws. */
const PARTS = [
  "QueryBar",
  "SavedViews",
  "SortPanel",
  "Table",
  "Filters",
  "Pagination",
  "SettingsMenu",
  "Root",
  "MixedRecords",
  "Announcer",
  "Search",
  "ActionBar",
];

// One for the file: Svelte keeps the first `ResizeObserver` it finds.
const observer = installResizeObserverStandIn();

describe("the parts drawn", () => {
  let uninstall: () => void;
  beforeAll(() => {
    uninstall = installPopoverStandIn();
  });
  afterAll(() => uninstall());

  it.each(listScenarios(PARTS))("$id $title", async ({ run }) => {
    installFakeClock("every");
    await run(createMount(observer));
  });
});
