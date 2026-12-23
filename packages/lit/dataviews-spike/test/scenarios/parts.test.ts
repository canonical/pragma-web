import {
  installFakeClock,
  installPopoverStandIn,
  listScenarios,
} from "@canonical/dataviews-core/testing";
import { afterAll, beforeAll, describe, it } from "vitest";
import mountScenario from "./mountScenario.js";

/** What this trial does not draw: the edge of a column, and the filters. */
const UNDRAWN = ["TABLE.SIZE.6", "DATA.REST.1"];

const drawn = listScenarios(["Table", "Pagination", "SettingsMenu"]).filter(
  ({ id }) => !UNDRAWN.includes(id),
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
