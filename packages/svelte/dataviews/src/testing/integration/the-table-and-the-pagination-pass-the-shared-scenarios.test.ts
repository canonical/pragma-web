// @vitest-environment jsdom
import {
  installFakeClock,
  installPopoverStandIn,
  listScenarios,
  standInDialogs,
} from "@canonical/dataviews-core/testing";
import { afterAll, beforeAll, describe, it } from "vitest";
import { mountScenario } from "../../../testing/index.js";

const scenarios = listScenarios([
  "Table",
  "Pagination",
  "Root",
  "MixedRecords",
  "Announcer",
]);

describe("the table and the pagination pass the shared scenarios", () => {
  let uninstall: () => void;
  beforeAll(() => {
    standInDialogs();
    uninstall = installPopoverStandIn();
  });
  afterAll(() => uninstall());

  it.each(scenarios)("$id $title", async ({ run }) => {
    installFakeClock("every");
    await run(mountScenario);
  });
});
