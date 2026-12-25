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
import { mountScenario, type PageSetup } from "../../../testing/index.js";

const english = resolveMessages();

/** Every part of the package, a table with its settings among them. */
const PARTS: PageSetup["parts"] = [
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

/**
 * The English a page still speaks, each element's shadow root searched as a
 * tree of its own: a search of the page's own tree finds the empty elements.
 */
const listEnglish = (page: ParentNode): readonly string[] =>
  [...page.querySelectorAll("*")].flatMap(({ shadowRoot }) => {
    if (shadowRoot === null) return [];
    const copy = document.createElement("div");
    copy.innerHTML = shadowRoot.innerHTML;
    // A server sends each element's stylesheets in its shadow root.
    for (const sheet of copy.querySelectorAll("style")) sheet.remove();
    return [...findEnglish(copy, english), ...listEnglish(shadowRoot)];
  });

/** The server's page of every part, over two machines, in the given words. */
const mount = (messages: DataViewsMessages) => {
  const { provider } = createMachineProvider({
    rows: [
      buildMachine("m-1", "alpha"),
      buildMachine("m-2", "beta", "failed", 8),
    ],
    navigation: createAddressedNavigation(),
    views: createStandInViewStore(),
  });
  installFakeClock("every");
  onTestFinished(() => {
    vi.useRealTimers();
  });
  standInDialogs();
  onTestFinished(installPopoverStandIn());
  const driver = mountScenario({
    // A scenario's page takes a provider over any records.
    provider: provider as unknown as PageSetup["provider"],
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
}: ReturnType<typeof mount>): Promise<void> => {
  driver.hydrate();
  await driver.settle();
  provider.store.selection.add(["m-1"]);
  driver.press({ role: "button", name: "‹tableSettings›" });
  await driver.settle();
};

describe("a whole replacement of the messages leaves no English", () => {
  it("in the server's page, nor once scripts run, with a row selected and the settings open", async () => {
    const page = mount(createTokenMessages(english));
    expect(page.driver.list("searchbox").map(({ name }) => name)).toContain(
      "‹search›",
    );
    expect(listEnglish(document)).toEqual([]);

    await work(page);

    expect(page.driver.list("group").map(({ name }) => name)).toContain(
      "‹actionBar›",
    );
    expect(page.driver.list("menuitem").map(({ name }) => name)).toContain(
      "‹resetTableSettings›",
    );
    expect(listEnglish(document)).toEqual([]);
  });

  it("while one message left in English is found in its element", async () => {
    const page = mount({
      ...createTokenMessages(english),
      actionBar: english.actionBar,
      submitFilters: english.submitFilters,
    });
    expect(listEnglish(document).join()).toContain(english.submitFilters);

    await work(page);

    expect(listEnglish(document).join()).toContain(english.actionBar);
  });
});
