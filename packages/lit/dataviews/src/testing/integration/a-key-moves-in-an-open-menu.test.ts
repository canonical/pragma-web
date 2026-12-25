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
} from "../../../testing/index.js";
import { createColumns } from "../../index.js";
import "../../lib/elements/DataViews/index.js";
import "../../lib/elements/DataViewsTable/index.js";

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", rowHeader: true, sortable: true },
    { field: "status", header: "Status" },
    { field: "owner", header: "Owner" },
    { field: "region", header: "Region" },
  ],
});

/** A table's page, and the keys pressed on whatever has the focus in it. */
const draw = () => {
  const page = drawPage(
    html`<ds-data-views .provider=${createStoryProvider()}
      ><ds-data-views-table
        id="machines"
        label="Machines"
        settings
        .columns=${columns}
      ></ds-data-views-table
    ></ds-data-views>`,
  );
  const table = page.querySelector("ds-data-views-table")?.shadowRoot;
  if (table == null) throw new Error("expected the table");
  const readFocused = (): Element | null => {
    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement != null) {
      active = active.shadowRoot.activeElement;
    }
    return active;
  };
  return {
    page,
    table,
    readFocus: () => readFocused()?.textContent,
    /** Press a key, and answer whether the page took it from the browser. */
    press: (key: string, held: KeyboardEventInit = {}): boolean => {
      const event = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        composed: true,
        ...held,
      });
      readFocused()?.dispatchEvent(event);
      flushUpdates(page);
      return event.defaultPrevented;
    },
    /** Open a menu by its button, the focus on its first enabled item. */
    open: async (button: HTMLElement | null | undefined): Promise<void> => {
      button?.click();
      await Promise.resolve();
      flushUpdates(page);
    },
    findButton: (column: string) =>
      table.querySelector<HTMLElement>(
        `th[data-control="heading:${column}"] .ds.data-table-header-menu`,
      ),
    findSettings: () =>
      table
        .querySelector("ds-data-table-settings-menu")
        ?.shadowRoot?.querySelector("button"),
  };
};

let uninstall: () => void;
beforeAll(() => {
  uninstall = installPopoverStandIn();
});
afterAll(() => uninstall());

describe("a letter moves in a header menu", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("moves the focus past the disabled item to the one whose words begin with it", async () => {
    const { findButton, open, press, readFocus } = draw();
    await open(findButton("name"));
    expect(readFocus()).toBe("Sort ascending");

    expect(press("m")).toBe(true);

    expect(readFocus()).toBe("Move column right");
  });

  it("keeps the letters typed as another key moves, and takes a letter that finds nothing", async () => {
    const { findButton, open, press, readFocus } = draw();
    await open(findButton("status"));

    press("m");
    press("End");
    expect(readFocus()).toBe("Move column right");
    press("o");
    expect(readFocus()).toBe("Move column left");

    expect(press("x")).toBe(true);
    expect(readFocus()).toBe("Move column left");
  });

  it("leaves a letter pressed with Control or Meta to the browser, and no other", async () => {
    const { findButton, open, press, readFocus } = draw();
    await open(findButton("name"));

    expect(press("m", { ctrlKey: true })).toBe(false);
    expect(press("m", { metaKey: true })).toBe(false);
    expect(readFocus()).toBe("Sort ascending");
    expect(press("m", { altKey: true })).toBe(true);
    expect(readFocus()).toBe("Move column right");
  });

  it("chooses on Space, which joins no letters", async () => {
    const { findButton, open, press, table } = draw();
    await open(findButton("name"));
    for (const letter of "sort") press(letter);

    expect(press(" ")).toBe(true);

    expect(
      table.querySelector("th[aria-sort]")?.getAttribute("aria-sort"),
    ).toBe("ascending");
  });

  it("forgets the letters as the menu closes", async () => {
    const { findButton, open, press, readFocus } = draw();
    await open(findButton("status"));
    press("m");
    press("Tab");

    await open(findButton("status"));
    press("End");
    // `mh` would find nothing.
    press("h");
    expect(readFocus()).toBe("Hide column");
  });

  it("forgets them, and stops its timer, as the table leaves the page", async () => {
    const { findButton, open, page, press } = draw();
    await open(findButton("status"));
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    press("m");
    expect(vi.getTimerCount()).toBe(1);

    page.querySelector("ds-data-views")?.remove();

    expect(vi.getTimerCount()).toBe(0);
  });

  it("moves nothing in the settings menu, whose items say no words of their own, and is taken there too", async () => {
    const { findSettings, open, press, readFocus } = draw();
    await open(findSettings());
    // A change, so that the reset can be chosen: its words begin with `r`.
    press("ArrowDown");
    press(" ");
    await open(findSettings());
    press("End");
    expect(readFocus()).toBe("Reset table settings");
    press("Home");
    const first = readFocus();

    for (const letter of "hmsr") {
      expect(press(letter)).toBe(true);
      expect(readFocus()).toBe(first);
    }
  });
});

/** A key pressed, and the item React's menu of the same columns goes to. */
type Step = readonly [key: string, item: string];

describe("Page Up and Page Down move by ten entries, as in React", () => {
  it.each<{ readonly column: string; readonly steps: readonly Step[] }>([
    {
      // Five entries round: ten on is the item itself.
      column: "name",
      steps: [
        ["PageDown", "Sort ascending"],
        ["PageUp", "Sort ascending"],
        ["End", "Move column right"],
        ["PageDown", "Move column right"],
      ],
    },
    {
      // Three: ten on is the next.
      column: "status",
      steps: [
        ["PageDown", "Move column left"],
        ["PageDown", "Move column right"],
        ["PageDown", "Hide column"],
        ["PageUp", "Move column right"],
        ["PageUp", "Move column left"],
      ],
    },
  ])("in the header menu of $column", async ({ column, steps }) => {
    const { findButton, open, press, readFocus } = draw();
    await open(findButton(column));

    for (const [key, item] of steps) {
      expect(press(key)).toBe(true);
      expect(readFocus()).toBe(item);
    }
  });

  it("in the settings menu, past separators and disabled items", async () => {
    const { findSettings, open, press, readFocus } = draw();
    await open(findSettings());
    const steps: readonly Step[] = [
      ["PageDown", "Move Owner right"],
      ["PageDown", "Hide Status"],
      ["PageDown", "Host is always shown"],
      ["PageUp", "Move Status right"],
      ["PageUp", "Move Region left"],
      ["PageUp", "Move Host right"],
      ["PageUp", "Move Owner left"],
      ["End", "Move Region left"],
      ["PageDown", "Move Status right"],
    ];

    for (const [key, item] of steps) {
      expect(press(key)).toBe(true);
      expect(readFocus()).toBe(item);
    }
  });

  it("keeps the letters typed", async () => {
    const { findButton, open, press, readFocus } = draw();
    await open(findButton("status"));

    press("m");
    press("PageDown");
    expect(readFocus()).toBe("Move column right");
    press("o");
    expect(readFocus()).toBe("Move column left");
  });
});
