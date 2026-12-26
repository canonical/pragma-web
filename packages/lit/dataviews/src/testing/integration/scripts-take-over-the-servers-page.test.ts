/*
 * Past the size a file usually keeps: the elements of a server's page take it
 * over together, so each part is tried here on one page beside the others,
 * mounted by the same function, for the same things: the focus, what was
 * entered, and what the first drawing may not change.
 */
import {
  createDataViewsProvider,
  createMemoryNavigation,
  createSavedViews,
  type NavigationAdapter,
} from "@canonical/dataviews-core";
import {
  createAddressedNavigation,
  createMachineSource,
  createStandInViewStore,
  installFakeClock,
  installPopoverStandIn,
  machineCollection,
  standInDialogs,
} from "@canonical/dataviews-core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountScenario, type PageSetup } from "../../../testing/index.js";

/** The parts of the page: a sortable, selectable table and its pagination. */
const PARTS: PageSetup["parts"] = [
  {
    part: "Table",
    label: "Machines",
    selectable: true,
    columns: [{ field: "name", sortable: true }, { field: "status" }],
  },
  { part: "Pagination" },
];

/** An address at `/machines` that starts on parameters of its own. */
const createAddress = (params: string): NavigationAdapter => {
  const memory = createMemoryNavigation({ params });
  return {
    read: memory.read,
    navigate: memory.navigate,
    subscribe: memory.subscribe,
    spellHref: (spelled) => `/machines?${spelled}`,
  };
};

/**
 * A server's page over a source that already holds its first page, with the
 * rows an application selected before it was drawn.
 */
const mount = (
  parts: PageSetup["parts"] = PARTS,
  query = "page=1&size=5",
  navigation = createAddressedNavigation(),
  selected: readonly string[] = [],
) => {
  const source = createMachineSource();
  const execute = vi.fn(source.execute);
  const provider = createDataViewsProvider({
    collection: machineCollection,
    source: { ...source, execute },
    navigation,
    views: createSavedViews(createStandInViewStore()),
    initialState: { query },
  });
  provider.store.selection.set(selected);
  const driver = mountScenario({
    // A scenario's page takes a provider over any records: this one's are
    // machines, which the page reads through the provider alone.
    provider: provider as unknown as PageSetup["provider"],
    parts,
    messages: {},
    scripts: false,
  });
  return {
    driver,
    execute,
    get table(): ShadowRoot {
      const table = document.querySelector("ds-data-views-table")?.shadowRoot;
      if (table == null) throw new Error("expected the server's table");
      return table;
    },
  };
};

describe("scripts take over the server's page", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("draws what the server drew, and asks the source for nothing a second time", async () => {
    installFakeClock("every");
    const { driver, execute, table } = mount();
    const row = table.querySelector("tbody tr");
    expect(driver.list("row")).toHaveLength(6);

    driver.hydrate();
    await driver.settle();

    expect(table.querySelector("tbody tr")).toBe(row);
    expect(driver.list("row")).toHaveLength(6);
    // The server asked nothing: it read what the source held. The first
    // observer starts the source, once, for the root and both its parts.
    expect(execute).toHaveBeenCalledTimes(1);
    driver.dispose();
  });

  it("gives way from links to buttons, and enables what waited for scripts", async () => {
    installFakeClock("every");
    const { driver } = mount();
    expect(driver.list("link").map(({ name }) => name)).toContain("Host");
    expect(driver.list("checkbox").every(({ disabled }) => disabled)).toBe(
      true,
    );

    driver.hydrate();
    await driver.settle();

    expect(driver.list("button").map(({ name }) => name)).toContain("Host");
    expect(driver.list("checkbox").some(({ disabled }) => disabled)).toBe(
      false,
    );
    // The pagination keeps its links.
    expect(driver.list("link").map(({ name }) => name)).toContain("Next page");
    driver.dispose();
  });

  it("keeps the focus on a sort link that becomes a button", async () => {
    installFakeClock("every");
    const { driver } = mount();
    driver.focus({ role: "link", name: "Host" });

    driver.hydrate();
    await driver.settle();

    expect(driver.readFocus()).toMatchObject({ role: "button", name: "Host" });
    driver.dispose();
  });

  it.each([
    { submit: "Apply page size", select: "size" },
    { submit: "Go to page", select: "page" },
  ])(
    "hands the focus on '$submit', which goes, to the select it submits",
    async ({ submit, select }) => {
      installFakeClock("every");
      const { driver } = mount();
      driver.focus({ role: "button", name: submit });
      const bar = document.querySelector(
        "ds-data-views-pagination",
      )?.shadowRoot;
      expect(bar?.activeElement?.textContent).toBe(submit);

      driver.hydrate();
      await driver.settle();

      expect(bar?.activeElement?.id).toBe(select);
      driver.dispose();
    },
  );

  it("takes over the search's GET form, which then applies each edit as it is typed", async () => {
    installFakeClock("every");
    const { driver } = mount([{ part: "Search" }, ...PARTS]);
    const search = { role: "searchbox", name: "Search" };

    driver.hydrate();
    await driver.settle();
    driver.type(search, "birch");
    await driver.settle();

    expect(driver.list("row")).toHaveLength(2);
    driver.dispose();
  });

  it("applies what was typed in the search before scripts ran, once the page is taken over", async () => {
    installFakeClock("every");
    const { driver } = mount([{ part: "Search" }, ...PARTS]);
    const input = document
      .querySelector("ds-data-views-search")
      ?.shadowRoot?.querySelector<HTMLInputElement>("input[type=search]");
    if (input == null) throw new Error("expected the server's search");
    input.value = "birch";

    driver.hydrate();
    await driver.settle();

    expect(input.isConnected).toBe(true);
    expect(input.value).toBe("birch");
    expect(driver.list("row")).toHaveLength(2);
    driver.dispose();
  });

  it.each([
    {
      field: "the search",
      part: "Search",
      selector: "input[type=search]",
      at: [2, 2, "none"],
    },
    {
      field: "the bar's entry",
      part: "QueryBar",
      selector: ".ds.query-input-entry",
      at: [2, 2, "none"],
    },
    {
      field: "a text filter",
      part: "Filters",
      selector: "input[name=name__contains]",
      at: [1, 4, "backward"],
    },
  ] as const)(
    "keeps the caret, or what is selected, in what the reader is typing in $field",
    async ({ part, selector, at: [start, end, direction] }) => {
      installFakeClock("every");
      // The bar's entry offers its suggestions as it takes the focus.
      const uninstall = installPopoverStandIn();
      const { driver } = mount([{ part }, ...PARTS]);
      const tag = `ds-data-views-${part === "QueryBar" ? "query-bar" : part.toLowerCase()}`;
      const root = document.querySelector(tag)?.shadowRoot;
      const input = root?.querySelector<HTMLInputElement>(selector);
      if (root == null || input == null) throw new Error("expected the field");
      input.value = "birch";
      input.focus();
      input.setSelectionRange(start, end, direction);

      driver.hydrate();
      await driver.settle();

      expect(root.activeElement).toBe(input);
      expect(input.value).toBe("birch");
      expect([
        input.selectionStart,
        input.selectionEnd,
        input.selectionDirection,
      ]).toEqual([start, end, direction]);
      driver.dispose();
      uninstall();
    },
  );

  it("keeps the focus and the number typed in a field that has no caret to read", async () => {
    installFakeClock("every");
    const address = createAddress("page=1&size=5");
    const { driver } = mount(
      [{ part: "Filters", primary: ["cores"] }, ...PARTS],
      "page=1&size=5",
      address,
    );
    const filters = document.querySelector("ds-data-views-filters")?.shadowRoot;
    const from = filters?.querySelector<HTMLInputElement>(
      "input[name=cores__gte]",
    );
    if (from == null) throw new Error("expected the field of the cores");
    from.value = "16";
    from.focus();

    driver.hydrate();
    await driver.settle();

    expect(filters?.activeElement).toBe(from);
    expect(from.value).toBe("16");
    expect(address.read().get("cores__gte")).toBe("16");
    driver.dispose();
  });

  it("takes over the filters: Clear links become buttons under the focus, and More filters stays open", async () => {
    installFakeClock("every");
    const { driver } = mount(
      [{ part: "Filters", primary: ["status"] }],
      "cores__gte=4&cores__gte__1=2&page=1&size=5",
    );
    const filters = document.querySelector("ds-data-views-filters")?.shadowRoot;
    const more = filters?.querySelector("details");
    if (more == null) throw new Error("expected the server's filters");
    expect(filters?.querySelector("form")?.getAttribute("method")).toBe("get");
    more.open = true;
    const [clear] = driver
      .list("link")
      .filter(({ name }) => name?.startsWith("Clear"));
    if (clear === undefined) throw new Error("expected a Clear link");
    driver.focus({ role: "link", name: clear.name });

    driver.hydrate();
    await driver.settle();

    expect(driver.readFocus()).toMatchObject({
      role: "button",
      name: clear.name,
    });
    expect(filters?.querySelector("details")?.open).toBe(true);
    expect(driver.list("link")).toEqual([]);
    driver.dispose();
  });

  it("takes over the query bar: links become buttons under the focus, and what was typed in its entry is kept", async () => {
    installFakeClock("every");
    const { driver, execute } = mount(
      [{ part: "QueryBar", quickFilters: ["status", "cores"] }, ...PARTS],
      "status=failed&page=1&size=5",
    );
    const bar = document.querySelector("ds-data-views-query-bar")?.shadowRoot;
    const entry = bar?.querySelector<HTMLInputElement>(".ds.query-input-entry");
    if (bar == null || entry == null) throw new Error("expected the bar");
    const links = driver.list("link").map(({ name }) => name);
    expect(links).toContain("Remove Status is failed");
    expect(links).toContain("Clear filters and search");
    expect(bar.querySelector("details.filters form")).not.toBeNull();
    expect(bar.querySelector(".ds.filter-button-panel form")).not.toBeNull();
    entry.value = "bir";
    driver.focus({ role: "link", name: "Remove Status is failed" });

    driver.hydrate();
    await driver.settle();

    expect(driver.readFocus()).toMatchObject({
      role: "button",
      name: "Remove Status is failed",
    });
    expect(entry.value).toBe("bir");
    expect(entry.isConnected).toBe(true);
    expect(driver.list("link").map(({ name }) => name)).not.toContain(
      "Clear filters and search",
    );
    expect(bar.querySelector("details.filters")).toBeNull();
    // Nothing applied what was typed: the source was asked once.
    expect(execute).toHaveBeenCalledTimes(1);
    driver.dispose();
  });

  /** The bar's Filters disclosure as a server draws it, opened by a reader. */
  const openDisclosure = () => {
    const bar = document.querySelector("ds-data-views-query-bar")?.shadowRoot;
    const disclosure = bar?.querySelector<HTMLDetailsElement>(
      ".ds.data-views-query-bar-filters-disclosure",
    );
    if (bar == null || disclosure == null) {
      throw new Error("expected the bar's Filters disclosure");
    }
    disclosure.open = true;
    return { bar, disclosure };
  };

  it.each([
    { field: "checkbox", selector: "input[type=checkbox]" },
    { field: "text field", selector: "input[type=text]" },
  ])(
    "hands the focus in a $field of the bar's Filters disclosure, which goes, to the bar's entry",
    async ({ selector }) => {
      installFakeClock("every");
      // The entry offers its suggestions as it takes the focus.
      const uninstall = installPopoverStandIn();
      const { driver } = mount([{ part: "QueryBar" }, ...PARTS]);
      const { bar, disclosure } = openDisclosure();
      const control = disclosure.querySelector<HTMLInputElement>(selector);
      if (control === null) throw new Error(`expected ${selector}`);
      control.focus();
      expect(bar.activeElement).toBe(control);

      driver.hydrate();
      await driver.settle();

      expect(disclosure.isConnected).toBe(false);
      expect(bar.activeElement?.getAttribute("data-control")).toBe("entry");
      driver.dispose();
      uninstall();
    },
  );

  it.each([
    { name: "Remove Status is running", at: 0, of: 1 },
    { name: "Clear Cores", at: 0, of: 2 },
    { name: "Clear Cores", at: 1, of: 2 },
    { name: "Match none of these instead", at: 0, of: 1 },
    { name: "Clear all", at: 0, of: 1 },
  ])(
    "keeps the focus on '$name' in the bar's open sheet, link $at of $of, as it becomes a button",
    async ({ name, at, of }) => {
      installFakeClock("every");
      standInDialogs();
      // Two refused filters on one field have links of one name.
      const { driver } = mount(
        [{ part: "QueryBar" }],
        "status=running&cores__gte=x&cores__lte=y",
      );
      const bar = document.querySelector("ds-data-views-query-bar")?.shadowRoot;
      const dialog = bar?.querySelector("dialog");
      if (bar == null || dialog == null) throw new Error("expected the sheet");
      dialog.open = true;
      // The bar behind the sheet has controls of the same names, and the
      // filters form below the chips has clear links of its own.
      const listInSheet = (selector: string): HTMLElement[] =>
        [...dialog.querySelectorAll<HTMLElement>(selector)].filter(
          (control) =>
            (control.getAttribute("aria-label") ??
              control.textContent.trim()) === name,
        );
      const links = listInSheet("a");
      expect(links).toHaveLength(of);
      links[at]?.focus();
      expect(bar.activeElement).toBe(links[at]);

      driver.hydrate();
      await driver.settle();

      const buttons = listInSheet("button");
      expect(buttons).toHaveLength(of);
      expect(bar.activeElement).toBe(buttons[at]);
      driver.dispose();
    },
  );

  it("drops what was typed in the bar's Filters disclosure and not sent, where the filters part applies the same text", async () => {
    installFakeClock("every");
    const type = (form: ParentNode | null | undefined): void => {
      const field = form?.querySelector<HTMLInputElement>(
        "input[name=region__contains]",
      );
      if (field == null) throw new Error("expected the field of a region");
      field.value = "east";
    };
    const query = "page=1&size=5";
    const first = createAddress(query);
    const { driver: bar } = mount(
      [{ part: "QueryBar" }, ...PARTS],
      query,
      first,
    );
    const { disclosure } = openDisclosure();
    type(disclosure);

    bar.hydrate();
    await bar.settle();

    expect(disclosure.isConnected).toBe(false);
    expect(first.read().get("region__contains")).toBeNull();
    expect(bar.list("row")).toHaveLength(6);
    bar.dispose();

    const second = createAddress(query);
    const { driver: filters } = mount(
      [{ part: "Filters", primary: ["region"] }, ...PARTS],
      query,
      second,
    );
    type(document.querySelector("ds-data-views-filters")?.shadowRoot);

    filters.hydrate();
    await filters.settle();

    expect(second.read().get("region__contains")).toBe("east");
    filters.dispose();
  });

  it("takes over the sort panel: its links become buttons under the focus", async () => {
    installFakeClock("every");
    const { driver } = mount(
      [{ part: "SortPanel" }, ...PARTS],
      "sort=name__asc&page=1&size=5",
    );
    driver.focus({ role: "link", name: "Remove" });

    driver.hydrate();
    await driver.settle();

    expect(driver.readFocus()).toMatchObject({
      role: "button",
      name: "Remove",
    });
    expect(driver.list("button").map(({ name }) => name)).toEqual(
      expect.arrayContaining(["Move up", "Move down", "Remove"]),
    );
    driver.dispose();
  });

  it("takes over the settings menu inside the table, the one the reader opened too", async () => {
    installFakeClock("every");
    const uninstall = installPopoverStandIn();
    const { driver, table } = mount([
      {
        part: "Table",
        id: "machines",
        label: "Machines",
        settings: true,
        columns: [{ field: "name", rowHeader: true }, { field: "status" }],
      },
    ]);
    const menu = table.querySelector("ds-data-table-settings-menu")?.shadowRoot;
    const trigger = menu?.querySelector("button");
    driver.press({ role: "button", name: "Table settings" });
    driver.focus({ role: "link", name: "Hide Status" });

    driver.hydrate();
    await driver.settle();

    expect(menu?.querySelector("button")).toBe(trigger);
    expect(trigger?.getAttribute("aria-expanded")).toBe("true");
    expect(driver.readFocus()).toMatchObject({
      role: "menuitem",
      name: "Hide Status",
    });
    expect(driver.list("link")).toEqual([]);
    driver.dispose();
    uninstall();
  });

  it("takes over the action bar, which shows once rows are selected and hands the focus back", async () => {
    installFakeClock("every");
    const { driver } = mount([...PARTS, { part: "ActionBar", actions: [] }]);

    driver.hydrate();
    await driver.settle();
    const [, first] = driver.list("checkbox");
    if (first === undefined) throw new Error("expected a row's checkbox");
    driver.press({ role: "checkbox", name: first.name });
    driver.focus({ role: "checkbox", name: first.name });
    await driver.settle();
    const [deselect] = driver
      .list("button")
      .filter(({ name }) => name?.startsWith("Deselect"));
    if (deselect === undefined) throw new Error("expected the bar");
    driver.focus({ role: "button", name: deselect.name });
    driver.press({ role: "button", name: deselect.name });
    await driver.settle();

    expect(driver.readFocus()).toMatchObject({
      role: "checkbox",
      name: first.name,
    });
    driver.dispose();
  });

  it("keeps the focus on the button that deselects in an action bar the server drew", async () => {
    installFakeClock("every");
    const { driver } = mount(
      [...PARTS, { part: "ActionBar", actions: [] }],
      undefined,
      undefined,
      ["m-1", "m-2"],
    );
    const deselect = { role: "button", name: "Deselect 2 machines" };
    driver.focus(deselect);

    driver.hydrate();
    await driver.settle();

    expect(driver.readFocus()).toMatchObject(deselect);
    driver.dispose();
  });

  it("takes over the saved views: the notice gives way to the select and its buttons", async () => {
    installFakeClock("every");
    standInDialogs();
    const { driver } = mount([{ part: "SavedViews" }, ...PARTS]);
    expect(driver.list("combobox").map(({ name }) => name)).not.toContain(
      "View",
    );

    driver.hydrate();
    await driver.settle();

    expect(driver.list("combobox").map(({ name }) => name)).toContain("View");
    expect(driver.list("button").map(({ name }) => name)).toContain("Save as…");
    driver.dispose();
  });

  it("takes over a virtualized table: the server's rows, then only those near the viewport", async () => {
    installFakeClock("every");
    const { driver, table } = mount(
      [
        {
          part: "Table",
          label: "Machines",
          estimatedRowHeight: 24,
          columns: [{ field: "name", rowHeader: true }],
        },
      ],
      "page=1&size=12",
    );
    const row = table.querySelector("tbody tr");
    expect(table.querySelectorAll("tbody tr")).toHaveLength(12);

    driver.hydrate();
    await driver.settle();

    expect(table.querySelector("tbody tr")).toBe(row);
    expect(table.querySelector("table")?.getAttribute("aria-rowcount")).toBe(
      "13",
    );
    expect(row?.getAttribute("aria-rowindex")).toBe("2");
    driver.dispose();
  });

  it("takes over a page whose address carries a table's arrangement, which leaves the address only then", async () => {
    installFakeClock("every");
    const query = "page=1&size=5";
    const address = createAddress(`${query}&table.machines.hidden=status`);
    const { driver } = mount(
      [
        { part: "Search" },
        { part: "Filters", primary: ["status"] },
        {
          part: "Table",
          id: "machines",
          label: "Machines",
          settings: true,
          columns: [{ field: "name", rowHeader: true }, { field: "status" }],
        },
        { part: "Pagination" },
      ],
      query,
      address,
    );
    const listCarried = (): (string | undefined)[] =>
      ["search", "filters", "pagination"]
        .flatMap((part) => [
          ...(document
            .querySelector(`ds-data-views-${part}`)
            ?.shadowRoot?.querySelectorAll<HTMLInputElement>(
              "input[type=hidden][name^='table.']",
            ) ?? []),
        ])
        .map((field) => field.closest("form")?.className);
    const carried = listCarried();
    expect(carried.length).toBeGreaterThanOrEqual(3);
    expect(driver.list("columnheader").map(({ name }) => name)).toEqual([
      "Host",
      "",
    ]);

    // Each part draws once as the server did: over the server's address.
    driver.hydrate();
    await driver.settle();

    expect(address.read().toString()).toBe(query);
    expect(listCarried()).toEqual([]);
    expect(driver.list("columnheader").map(({ name }) => name)).toEqual([
      "Host",
      "",
    ]);
    driver.dispose();
  });

  it("refuses a server's page that differs from its first drawing, in an attribute too", () => {
    installFakeClock("every");
    const { driver, table } = mount();

    table.querySelector("a.sort")?.setAttribute("href", "/elsewhere");

    expect(() => driver.hydrate()).toThrow(
      "<ds-data-views-table> draws another page than the server sent",
    );
    driver.dispose();
  });
});
