// @vitest-environment jsdom
import type { DataViewsMessages } from "@canonical/dataviews-core";
import { resolveMessages } from "@canonical/dataviews-core/bindings";
import {
  buildMachine,
  createAddressedNavigation,
  createMachineProvider,
  createStandInViewStore,
  createTokenMessages,
  findEnglish,
  installFakeClock,
  installPopoverStandIn,
  standInDialogs,
} from "@canonical/dataviews-core/testing";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { mountScenario, type ScenarioSetup } from "../../../testing/index.js";

const english = resolveMessages();

/** Every part of the package, a table with its settings among them. */
const PARTS: ScenarioSetup["parts"] = [
  { part: "Search" },
  { part: "QueryBar", quickFilters: ["status"] },
  { part: "Filters", primary: ["status"] },
  { part: "SortPanel" },
  { part: "SavedViews" },
  { part: "ActionBar" },
  {
    part: "Table",
    id: "t",
    label: "Machines",
    selectable: true,
    settings: true,
    columns: [
      { field: "name", header: "Name", sortable: true, resizable: true },
      { field: "status", header: "Status", sortable: true, hideable: false },
      { field: "cores", header: "Cores" },
    ],
  },
  { part: "Pagination" },
];

/** The server's page of every part, over two machines, in the given words. */
const mount = async (messages: DataViewsMessages) => {
  installFakeClock("every");
  onTestFinished(() => {
    vi.useRealTimers();
  });
  standInDialogs();
  onTestFinished(installPopoverStandIn());
  const { provider } = createMachineProvider({
    rows: [
      buildMachine("m-1", "alpha"),
      buildMachine("m-2", "beta", "failed", 8),
    ],
    navigation: createAddressedNavigation(),
    views: createStandInViewStore(),
  });
  const driver = await mountScenario({
    // A scenario's page takes a provider over any records.
    provider: provider as unknown as ScenarioSetup["provider"],
    parts: PARTS,
    messages,
    scripts: false,
  });
  onTestFinished(() => driver.dispose());
  return { driver, provider };
};

/** Start the scripts, select a row and open the table's settings. */
const work = async ({
  driver,
  provider,
}: Awaited<ReturnType<typeof mount>>): Promise<void> => {
  driver.hydrate();
  await driver.settle();
  provider.store.selection.add(["m-1"]);
  driver.press({ role: "button", name: "‹tableSettings›" });
  await driver.settle();
};

describe("a whole replacement of the messages leaves no English", () => {
  it("in the server's page, nor once scripts run, with a row selected and the settings open", async () => {
    const page = await mount(createTokenMessages(english));
    expect(page.driver.list("searchbox").map(({ name }) => name)).toContain(
      "‹search›",
    );
    expect(findEnglish(document.body, english)).toEqual([]);

    await work(page);

    expect(page.driver.list("group").map(({ name }) => name)).toContain(
      "‹actionBar›",
    );
    expect(page.driver.list("menuitem").map(({ name }) => name)).toContain(
      "‹resetTableSettings›",
    );
    expect(findEnglish(document.body, english)).toEqual([]);
  });

  it("while a message left in English is found", async () => {
    const page = await mount({
      ...createTokenMessages(english),
      actionBar: english.actionBar,
      submitFilters: english.submitFilters,
    });
    expect(findEnglish(document.body, english).join()).toContain(
      english.submitFilters,
    );

    await work(page);

    expect(findEnglish(document.body, english).join()).toContain(
      english.actionBar,
    );
  });
});
