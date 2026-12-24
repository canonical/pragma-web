// @vitest-environment jsdom
import {
  installFakeClock,
  installPopoverStandIn,
  listScenarios,
  standInDialogs,
} from "@canonical/dataviews-core/testing";
import { afterAll, beforeAll, describe, it } from "vitest";
import { mountScenario } from "../../../testing/index.js";

/**
 * The scenarios of the parts drawn that also mount the filters form, which
 * is not drawn yet: each leaves this list as the form arrives.
 */
const WAITING_FOR_THE_FILTERS: readonly string[] = [
  "DATA.REST.1",
  "ROOT.INPUT.1",
];

const scenarios = listScenarios([
  "Table",
  "Pagination",
  "Root",
  "MixedRecords",
  "Announcer",
]).filter(({ id }) => !WAITING_FOR_THE_FILTERS.includes(id));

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
