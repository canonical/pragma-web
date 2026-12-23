/**
 * React's query bar does what every binding's must: each shared scenario,
 * run over React's page.
 */

import {
  installFakeClock,
  installPopoverStandIn,
  listScenarios,
} from "@canonical/dataviews-core/testing";
import { afterAll, beforeAll, describe, it } from "vitest";
import { mountScenario } from "../../../testing/index.js";

describe("the query bar", () => {
  let uninstall: () => void;
  beforeAll(() => {
    uninstall = installPopoverStandIn();
  });
  afterAll(() => uninstall());

  it.each(listScenarios(["QueryBar"]))("$id $title", async ({ run }) => {
    installFakeClock("every");
    await run(mountScenario);
  });
});
