// @vitest-environment jsdom
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import {
  createFixtureProvider,
  mountScenario,
  type ScenarioSetup,
} from "../../../testing/index.js";

describe("a press with Shift adds a sort", () => {
  it("keeps the first heading's order and adds the second's after it", async () => {
    const provider = createFixtureProvider();
    const driver = await mountScenario({
      provider: provider as unknown as ScenarioSetup["provider"],
      parts: [
        {
          part: "Table",
          label: "Machines",
          columns: [
            { field: "name", header: "Name", sortable: true },
            { field: "status", header: "Status", sortable: true },
          ],
        },
      ],
      messages: {},
      scripts: true,
    });
    const press = (heading: string, shiftKey: boolean): void => {
      document
        .querySelector(`[data-control="heading:${heading}"] button.sort`)
        ?.dispatchEvent(
          // A pointer's click, which counts its presses; a key's counts none.
          new MouseEvent("click", { bubbles: true, detail: 1, shiftKey }),
        );
      flushSync();
    };

    press("name", false);
    press("status", true);

    expect(provider.store.query.state.get().slice.sort).toEqual([
      { field: "name", direction: "asc" },
      { field: "status", direction: "asc" },
    ]);
    driver.dispose();
  });
});
