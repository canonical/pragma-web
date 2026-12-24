import {
  installFakeClock,
  installPopoverStandIn,
  listScenarios,
  standInDialogs,
} from "@canonical/dataviews-core/testing";
import { afterAll, beforeAll, describe, it } from "vitest";
import { mountScenario } from "../../../testing/index.js";

describe("the shared scenarios", () => {
  let uninstall: () => void;
  beforeAll(() => {
    standInDialogs();
    uninstall = installPopoverStandIn();
  });
  afterAll(() => uninstall());

  it.for(listScenarios())("$id $title", async ({ run }) => {
    installFakeClock("every");
    await run(mountScenario);
  });
});
