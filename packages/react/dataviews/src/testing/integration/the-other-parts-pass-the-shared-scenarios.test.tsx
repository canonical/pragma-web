/**
 * React's table and controls do what every binding's must: each shared
 * scenario but the query bar's, run over React's page.
 */

import {
  installFakeClock,
  installPopoverStandIn,
  listScenarios,
} from "@canonical/dataviews-core/testing";
import { afterAll, beforeAll, describe, it } from "vitest";
import { mountScenario } from "../../../testing/index.js";

const scenarios = listScenarios().filter(({ part }) => part !== "QueryBar");

describe("the table and the controls", () => {
  let uninstall: () => void;
  beforeAll(() => {
    uninstall = installPopoverStandIn();
  });
  afterAll(() => uninstall());

  it.each(scenarios)("$id $title", async ({ run }) => {
    installFakeClock("every");
    await run(mountScenario);
  });
});
