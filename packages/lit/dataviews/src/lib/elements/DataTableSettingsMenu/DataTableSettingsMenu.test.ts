import {
  installPopoverStandIn,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import { html } from "lit";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import { createColumns } from "../../../index.js";
import "../DataViews/index.js";
import "../DataViewsTable/index.js";
import "./index.js";

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", rowHeader: true },
    { field: "status", header: "Status" },
    { field: "owner", header: "Owner" },
  ],
});

const draw = (provider = createStoryProvider()) => {
  const page = drawPage(
    html`<ds-data-views .provider=${createStoryProvider()}
      ><ds-data-views-table
        id="machines"
        label="Machines"
        settings
        .provider=${provider}
        .columns=${columns}
      ></ds-data-views-table
    ></ds-data-views>`,
  );
  const table = page.querySelector("ds-data-views-table")?.shadowRoot;
  const root = table?.querySelector("ds-data-table-settings-menu")?.shadowRoot;
  const trigger = root?.querySelector("button");
  if (table == null || root == null || trigger == null) {
    throw new Error("expected the table's settings menu");
  }
  const open = async () => {
    trigger.click();
    await Promise.resolve();
    flushUpdates(page);
    return [...root.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  };
  return { page, table, root, trigger, open, provider };
};

describe("ds-data-table-settings-menu", () => {
  let uninstall: () => void;
  beforeAll(() => {
    uninstall = installPopoverStandIn();
  });
  afterAll(() => uninstall());
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("is the table's icon button, named in the table's words, with no property of its own", () => {
    const { root, trigger } = draw();

    expect(trigger.className).toBe(
      "ds button tertiary ds icon-button ds data-table-settings-menu",
    );
    expect(trigger.getAttribute("aria-label")).toBe("Table settings");
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.disabled).toBe(false);
    expect(root.host).not.toHaveProperty("provider");
    expect(root.host).not.toHaveProperty("label");
  });

  it("lists each column's changes around its heading, then the reset", async () => {
    const { open } = draw();

    const items = await open();

    expect(items.map(({ textContent }) => textContent?.trim())).toEqual([
      "Host is always shown",
      "Move Host left",
      "Move Host right",
      "Hide Status",
      "Move Status left",
      "Move Status right",
      "Hide Owner",
      "Move Owner left",
      "Move Owner right",
      "Reset table settings",
    ]);
    // What would change nothing keeps its place, and cannot be chosen.
    expect(
      items
        .filter((item) => item.getAttribute("aria-disabled") === "true")
        .map(({ textContent }) => textContent?.trim()),
    ).toEqual(["Move Host left", "Move Owner right", "Reset table settings"]);
  });

  it("changes the columns of the table that draws it, and gives the focus back to its button", async () => {
    const { page, table, root, trigger, open } = draw();
    const hide = (await open()).find(
      ({ textContent }) => textContent?.trim() === "Hide Status",
    );

    hide?.click();
    await Promise.resolve();
    flushUpdates(page);

    expect(
      [...table.querySelectorAll("thead th[data-column]")].length,
    ).toBeLessThanOrEqual(2);
    expect(table.textContent).not.toContain("Status");
    expect(root.activeElement).toBe(trigger);
    expect((await open()).at(-1)?.getAttribute("aria-disabled")).toBeNull();
  });

  it("draws nothing outside a table with settings, and says so once", async () => {
    vi.useFakeTimers();
    const said = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const page = drawPage(
      html`<ds-data-views .provider=${createStoryProvider()}
        ><ds-data-table-settings-menu></ds-data-table-settings-menu
      ></ds-data-views>`,
    );
    await vi.runAllTimersAsync();

    expect(said.mock.calls).toEqual([
      [
        "<ds-data-table-settings-menu> is drawn by a <ds-data-views-table> with settings: it is in none. It draws nothing.",
      ],
    ]);
    expect(
      page.querySelector("ds-data-table-settings-menu")?.shadowRoot
        ?.childElementCount ?? 0,
    ).toBe(0);
  });
});
