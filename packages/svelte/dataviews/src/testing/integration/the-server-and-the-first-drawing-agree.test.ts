// @vitest-environment jsdom
import {
  createArraySource,
  createDataViewsProvider,
  createRequestNavigation,
  type NavigationAdapter,
} from "@canonical/dataviews-core";
import {
  barMachineCollection,
  barMachines,
  createRecordingNavigation,
  installPopoverStandIn,
  type ScenarioDriver,
} from "@canonical/dataviews-core/testing";
import axe from "axe-core";
import { flushSync, hydrate, mount, tick, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  ControlsPage,
  createFixtureProvider,
  loadServerPage,
  MachinesPage,
  mountScenario,
  QueryPage,
  readDrawing,
  type ScenarioSetup,
} from "../../../testing/index.js";

/** A provider over an address, which can say a page and an ordering. */
const createAddressed = () =>
  createFixtureProvider(
    createRequestNavigation({
      url: "https://example.test/machines?page=1&size=5",
    }),
  );

/** jsdom lays nothing out, so contrast is left to a browser. */
const RULES: axe.RunOptions = {
  runOnly: {
    type: "tag",
    values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
  },
  rules: { "color-contrast": { enabled: false } },
};

/** The rules a page breaks, each with the elements that break it. */
const listViolations = async (element: Element) =>
  (await axe.run(element, RULES)).violations.map((violation) => ({
    rule: violation.id,
    targets: violation.nodes.map((node) => node.target.join(" ")),
  }));

/** The machine each row of a page's table names. */
const listNames = (within: Element) =>
  Array.from(
    within.querySelectorAll("tbody > tr"),
    (row) => /\w+\.example\.com/.exec(row.textContent)?.[0],
  );

describe("the server and the first drawing agree", () => {
  const container = document.createElement("div");
  document.body.append(container);
  let page: ReturnType<typeof mount> | null = null;
  afterEach(() => {
    if (page !== null) unmount(page);
    page = null;
    container.replaceChildren();
  });

  it("draws the server's page afresh, and hydrates it keeping every row", async () => {
    const provider = createAddressed();
    const render = await loadServerPage("renderMachinesPage");
    container.innerHTML = render({ provider });
    const served = readDrawing(container);
    const servedRows = [...container.querySelectorAll("tr")];
    expect(servedRows).toHaveLength(6);

    const apart = document.createElement("div");
    const afresh = mount(MachinesPage, { target: apart, props: { provider } });
    expect(readDrawing(apart)).toBe(served);
    unmount(afresh);

    page = hydrate(MachinesPage, { target: container, props: { provider } });
    expect(readDrawing(container)).toBe(served);
    flushSync();

    expect([...container.querySelectorAll("tr")]).toEqual(servedRows);
    // Scripts have taken over: the checkboxes work, and the sort is a button.
    expect(container.querySelector("tbody input")).toHaveProperty(
      "disabled",
      false,
    );
    expect(container.querySelector("thead .sort")?.localName).toBe("button");
  });

  it("draws links and GET forms on a server only where an address can say them", async () => {
    const render = await loadServerPage("renderMachinesPage");

    container.innerHTML = render({ provider: createAddressed() });
    expect(container.querySelector("thead a.sort")).not.toBeNull();
    expect(container.querySelectorAll('form[method="get"]')).toHaveLength(2);
    expect(container.querySelectorAll("select[name]")).toHaveLength(2);
    expect(container.querySelector("nav a.ds.page-control")).not.toBeNull();
    expect(container.querySelector("tbody input")).toHaveProperty(
      "disabled",
      true,
    );

    container.innerHTML = render({ provider: createFixtureProvider() });
    expect(container.querySelector("a")).toBeNull();
    expect(container.querySelector("form[method]")).toBeNull();
    expect(container.querySelector("select[name]")).toBeNull();
  });

  it("draws the query parts as GET forms and links only where an address can say them", async () => {
    const render = await loadServerPage("renderQueryPage");

    container.innerHTML = render({
      provider: createFixtureProvider(
        createRequestNavigation({
          url: "https://example.test/machines?status=failed&q=web",
        }),
      ),
    });
    const forms = [...container.querySelectorAll("form")];
    expect(forms).toHaveLength(6);
    for (const form of forms) {
      expect(form.getAttribute("method")).toBe("get");
      // What the form does not edit rides along, hidden.
      expect(form.querySelector('input[type="hidden"]')).not.toBeNull();
    }
    // Each form has its submit button, the sheet's standing in its footer.
    expect(container.querySelectorAll('button[type="submit"]')).toHaveLength(6);
    expect(
      container.querySelector('search > form input[type="search"]'),
    ).toHaveProperty("name", "q");
    expect(
      container.querySelector(".ds.data-views-query-bar .ds.query-input-entry"),
    ).toHaveProperty("name", "q");
    expect(
      container.querySelector<HTMLInputElement>(
        '.ds.data-views-filters input[type="checkbox"]',
      )?.name,
    ).toBe("status");
    expect(container.querySelector("a.remove")).not.toBeNull();
    expect(container.querySelector("a.clear")).not.toBeNull();
    expect(container.querySelector(".ds.filter-options a.word")).not.toBeNull();
    expect(container.querySelector("[data-hydrated]")).toBeNull();

    container.innerHTML = render({ provider: createFixtureProvider() });
    expect(container.querySelector("a")).toBeNull();
    expect(container.querySelector("form[method]")).toBeNull();
    expect(container.querySelector("input[name]")).toBeNull();
    expect(container.querySelector('button[type="submit"]')).toBeNull();
    expect(container.querySelector("[data-hydrated]")).toBeNull();
  });

  it("keeps what a reader typed, opened and focused before scripts took over", async () => {
    const provider = createFixtureProvider(
      createRecordingNavigation({
        href: "/machines",
        params: "status=failed&cores__gte=4&cores__gte__1=2",
      }).navigation,
    );
    const render = await loadServerPage("renderQueryPage");
    container.innerHTML = render({ provider });
    const entry = container.querySelector<HTMLInputElement>(
      ".ds.data-views-query-bar .ds.query-input-entry",
    );
    const more = container.querySelector<HTMLDetailsElement>(
      ":scope > .ds.data-views-filters details.more",
    );
    const clear = container.querySelector<HTMLAnchorElement>(
      ":scope > .ds.data-views-filters .ds.data-views-filters-further-conjunct a.clear",
    );
    if (entry === null || more === null || clear === null) {
      throw new Error("the server drew no entry, disclosure or Clear link");
    }
    entry.value = "web";
    more.open = true;
    clear.focus();

    page = hydrate(QueryPage, { target: container, props: { provider } });
    flushSync();

    expect(entry.isConnected).toBe(true);
    expect(entry.value).toBe("web");
    expect(entry.getAttribute("role")).toBe("combobox");
    expect(more.isConnected).toBe(true);
    expect(more.open).toBe(true);
    expect(document.activeElement?.localName).toBe("button");
    expect(document.activeElement?.textContent).toBe(clear.textContent);
    expect(container.querySelector(".ds.data-views-query-bar")).toHaveProperty(
      "dataset.hydrated",
      "",
    );
  });

  it("keeps and applies what a reader edited in the filters before scripts took over", async () => {
    const provider = createFixtureProvider(
      createRecordingNavigation({ href: "/machines", params: "" }).navigation,
    );
    const render = await loadServerPage("renderQueryPage");
    container.innerHTML = render({ provider });
    const form = container.querySelector(":scope > .ds.data-views-filters");
    const text = form?.querySelector<HTMLInputElement>(
      ".ds.data-views-filters-text input.input",
    );
    const bound = form?.querySelector<HTMLInputElement>(
      '.ds.data-views-filters-bound input[type="number"]',
    );
    const choice = form?.querySelector<HTMLInputElement>(
      '.ds.data-views-filters-choices input[value="failed"]',
    );
    if (text == null || bound == null || choice == null) {
      throw new Error("the server drew no text, bound or choice control");
    }
    text.value = "alder";
    bound.value = "8";
    choice.checked = true;

    page = hydrate(QueryPage, { target: container, props: { provider } });
    // Each control still holds the edit as hydration ends, before any effect.
    expect([text.value, bound.value, choice.checked]).toEqual([
      "alder",
      "8",
      true,
    ]);
    flushSync();

    // The machine was told: a filter that applies leaves "More filters", so
    // each control is found again by what names it.
    const find = ({ dataset }: HTMLInputElement) =>
      [...(form?.querySelectorAll<HTMLInputElement>("input") ?? [])].find(
        (input) => input.dataset.control === dataset.control,
      );
    expect([
      find(text)?.value,
      find(bound)?.value,
      find(choice)?.checked,
    ]).toEqual(["alder", "8", true]);
    const applied = provider.store.query.state
      .get()
      .slice.filter.map(({ operands }) => operands.join());
    expect(applied).toEqual(expect.arrayContaining(["alder", "8", "failed"]));
  });

  it.each([
    { select: "page", from: "2", early: "3", query: "page=3&size=5" },
    { select: "page-size", from: "5", early: "10", query: "page=1&size=10" },
  ])(
    "applies a $select chosen before scripts took over, and a later one once",
    async ({ select: name, from, early, query }) => {
      const { navigation, writes } = createRecordingNavigation({
        href: "/machines",
        params: "page=2&size=5",
      });
      const provider = createFixtureProvider(navigation);
      const render = await loadServerPage("renderMachinesPage");
      container.innerHTML = render({ provider });
      const select = container.querySelector<HTMLSelectElement>(
        `nav form.${name} select`,
      );
      if (select === null) throw new Error("the server drew no select");
      expect(select.value).toBe(from);
      select.value = early;

      page = hydrate(MachinesPage, { target: container, props: { provider } });
      flushSync();

      expect(select.isConnected).toBe(true);
      expect(select.value).toBe(early);
      // The one step a reader's Back takes back.
      expect(writes).toEqual([[query, "push"]]);
      const apart = document.createElement("div");
      apart.innerHTML = render({
        provider: createFixtureProvider(
          createRecordingNavigation({ href: "/machines", params: query })
            .navigation,
        ),
      });
      expect(listNames(container)).toEqual(listNames(apart));

      select.value = from;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      flushSync();
      expect(select.value).toBe(from);
      expect(writes).toHaveLength(2);
    },
  );

  describe.each(["an address", "no address"])("at %s", (at) => {
    /** The navigation of a page whose address can, or cannot, be said. */
    const createNavigation = (params: string) =>
      createRecordingNavigation({
        ...(at === "an address" ? { href: "/machines" } : {}),
        params,
      });

    /** A server's page of one part, a reader about to use it. */
    const mountServed = (
      provider: object,
      part: ScenarioSetup["parts"][number],
    ) =>
      mountScenario({
        provider: provider as ScenarioSetup["provider"],
        parts: [part],
        messages: {},
        scripts: false,
      });

    /** A provider over the bar's machines, of every kind of field. */
    const createBarProvider = (navigation: NavigationAdapter) =>
      createDataViewsProvider({
        collection: barMachineCollection,
        source: createArraySource({
          collection: barMachineCollection,
          rows: barMachines,
        }),
        navigation,
      });

    /** Say each filter that applies. */
    const listApplied = ({
      store,
    }: ReturnType<typeof createBarProvider>): readonly string[] =>
      store.query.state
        .get()
        .slice.filter.map(
          ({ field, operator, operands }) => `${field} ${operator} ${operands}`,
        );

    /** Name the controls of a role that are checked. */
    const listChecked = (driver: ScenarioDriver, role: string) =>
      driver
        .list(role)
        .filter(({ checked }) => checked === true)
        .map(({ name }) => name);

    /** Open the quick filter's panel, as its button does without scripts. */
    const openPanel = (driver: ScenarioDriver, field: string): void => {
      // The chip of a filter that applies has a part of that name before it.
      const button = driver
        .list("button")
        .findLast(({ name }) => name?.toLowerCase().startsWith(field));
      if (button === undefined) throw new Error("no quick filter to open");
      driver.press(button);
    };

    /** The input of a quick filter's panel, by the control it is. */
    const findInput = (id: string): HTMLInputElement => {
      const input = document.querySelector<HTMLInputElement>(
        `.ds.filter-button-panel input[data-control="${id}"]`,
      );
      if (input === null) throw new Error(`no input "${id}"`);
      return input;
    };

    /** Type over what an input holds, as a reader who stays in it does. */
    const typeIn = (input: HTMLInputElement, text: string): void => {
      input.focus();
      input.value = text;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      flushSync();
    };

    /** What an input shows, and why what it holds does not apply. */
    const readInput = (id: string) => {
      const input = findInput(id);
      return {
        // A unit stands off its number by a space that does not break.
        value: input.value.replaceAll("\u00a0", " "),
        invalid: input.getAttribute("aria-invalid"),
        fault: (input.getAttribute("aria-describedby") ?? "")
          .split(" ")
          .map((one) => document.getElementById(one)?.textContent)
          .join(" "),
      };
    };

    /** A bar with one quick filter, whose panel is open. */
    const openQuickFilter = async (
      field: string,
      params: string,
      scripts = false,
    ) => {
      const { navigation, writes } = createNavigation(
        `${params}page=1&size=50`,
      );
      const provider = createBarProvider(navigation);
      const driver = await mountScenario({
        provider: provider as object as ScenarioSetup["provider"],
        parts: [
          {
            part: "QueryBar",
            quickFilters: [{ field, arrangement: "button" }],
          },
        ],
        messages: {},
        scripts,
      });
      openPanel(driver, field);
      return { driver, provider, writes };
    };

    let uninstallPopovers: () => void;
    beforeEach(() => {
      uninstallPopovers = installPopoverStandIn();
    });
    afterEach(() => uninstallPopovers());

    it.each(
      ["the filters", "a quick filter"].flatMap((where) => [
        { where, from: "Any", to: "Has a value" },
        { where, from: "Has a value", to: "Any" },
        { where, from: "Has a value", to: "Has no value" },
      ]),
    )(
      "applies a presence chosen in $where before scripts took over once, from $from to $to",
      async ({ where, from, to }) => {
        /** What each of the three radios asks of the owner. */
        const asked: Record<string, readonly string[]> = {
          Any: [],
          "Has a value": ["owner isSet true"],
          "Has no value": ["owner isSet false"],
        };
        const { navigation, writes } = createNavigation(
          `${from === "Any" ? "" : "owner__isSet=true&"}page=1&size=50`,
        );
        const provider = createBarProvider(navigation);
        const isQuick = where === "a quick filter";
        const driver = await mountServed(
          provider,
          isQuick
            ? {
                part: "QueryBar",
                quickFilters: [{ field: "owner", arrangement: "button" }],
              }
            : { part: "Filters", primary: ["owner"] },
        );
        try {
          if (isQuick) openPanel(driver, "owner");
          expect(listChecked(driver, "radio")).toEqual([from]);
          driver.press({ role: "radio", name: to });

          driver.hydrate();

          expect(listChecked(driver, "radio")).toEqual([to]);
          expect(listApplied(provider)).toEqual(asked[to]);
          expect(writes).toHaveLength(1);

          driver.press({ role: "radio", name: from });
          expect(listChecked(driver, "radio")).toEqual([from]);
          expect(listApplied(provider)).toEqual(asked[from]);
          expect(writes).toHaveLength(2);
        } finally {
          driver.dispose();
        }
      },
    );

    it.each([
      { did: "ticked", from: [], early: "failed", to: ["failed"] },
      { did: "unticked", from: ["failed"], early: "failed", to: [] },
      {
        did: "ticked beside another",
        from: ["failed"],
        early: "running",
        to: ["running", "failed"],
      },
    ])(
      "applies an option $did in a quick filter before scripts took over once",
      async ({ from, early, to }) => {
        const { navigation, writes } = createNavigation(
          `${from.map((value) => `status=${value}&`).join("")}page=1&size=5`,
        );
        const provider = createFixtureProvider(navigation);
        const driver = await mountServed(provider, {
          part: "QueryBar",
          quickFilters: [{ field: "status", arrangement: "button" }],
        });
        const readApplied = () =>
          provider.store.query.state
            .get()
            .slice.filter.flatMap(({ operands }) => operands)
            .sort();
        try {
          openPanel(driver, "status");
          expect(listChecked(driver, "checkbox")).toEqual(from);
          driver.press({ role: "checkbox", name: early });

          driver.hydrate();

          expect(listChecked(driver, "checkbox")).toEqual(to);
          expect(readApplied()).toEqual([...to].sort());
          expect(writes).toHaveLength(1);

          driver.press({ role: "checkbox", name: early });
          expect(listChecked(driver, "checkbox")).toEqual(from);
          expect(readApplied()).toEqual(from);
          expect(writes).toHaveLength(2);
        } finally {
          driver.dispose();
        }
      },
    );

    /** A value of each kind of field: as it is typed, and as it applies. */
    const VALUES = {
      "memory:gte": [
        { typed: "8 GiB", applies: "8192" },
        { typed: "16 GiB", applies: "16384" },
        { typed: "32 GiB", applies: "32768" },
      ],
      "hostname:contains": [
        { typed: "alder", applies: "alder" },
        { typed: "birch", applies: "birch" },
        { typed: "cedar", applies: "cedar" },
      ],
      "deployed:gte": [
        { typed: "2025-01-01", applies: "2025-01-01" },
        { typed: "2025-02-01", applies: "2025-02-01" },
        { typed: "2025-03-01", applies: "2025-03-01" },
      ],
    } as const;

    it.each(
      (["memory:gte", "hostname:contains", "deployed:gte"] as const).flatMap(
        (id) => [
          { id, did: "typed", from: null, early: VALUES[id][1] },
          { id, did: "replaced", from: VALUES[id][0], early: VALUES[id][1] },
          { id, did: "cleared", from: VALUES[id][0], early: null },
        ],
      ),
    )(
      "applies a value $did in $id before scripts took over once, and a later one once more",
      async ({ id, from, early }) => {
        const [field = "", operator] = id.split(":");
        const { driver, provider, writes } = await openQuickFilter(
          field,
          from === null ? "" : `${field}__${operator}=${from.applies}&`,
        );
        const later = VALUES[id][2];
        try {
          expect(readInput(id).value).toBe(from?.typed ?? "");
          typeIn(findInput(id), early?.typed ?? "");

          driver.hydrate();

          expect(readInput(id)).toMatchObject({
            value: early?.typed ?? "",
            invalid: null,
          });
          expect(listApplied(provider)).toEqual(
            early === null ? [] : [`${field} ${operator} ${early.applies}`],
          );
          expect(writes).toHaveLength(1);

          typeIn(findInput(id), later.typed);
          expect(writes).toHaveLength(1);
          driver.leave();
          expect(readInput(id).value).toBe(later.typed);
          expect(listApplied(provider)).toEqual([
            `${field} ${operator} ${later.applies}`,
          ]);
          expect(writes).toHaveLength(2);

          provider.store.query.clear(["filter"]);
          flushSync();
          expect(readInput(id).value).toBe("");
        } finally {
          driver.dispose();
        }
      },
    );

    it.each([
      { did: "typed on", more: "6 GiB", shown: "16 GiB", applies: "16384" },
      { did: "left", more: "", shown: "1 MiB", applies: "1" },
    ])(
      "keeps text as typed while the reader is in it as scripts take over, then $did",
      async ({ more, shown, applies }) => {
        const id = "memory:gte";
        const { driver, provider, writes } = await openQuickFilter(
          "memory",
          "",
        );
        try {
          typeIn(findInput(id), "1");

          driver.hydrate();

          expect(readInput(id)).toMatchObject({ value: "1", invalid: null });
          expect(listApplied(provider)).toEqual(["memory gte 1"]);
          expect(writes).toHaveLength(1);

          if (more !== "") {
            const input = findInput(id);
            typeIn(input, `${input.value}${more}`);
            driver.pressKey(null, { key: "Enter" });
          }
          driver.leave();

          expect(readInput(id)).toMatchObject({ value: shown, invalid: null });
          expect(listApplied(provider)).toEqual([`memory gte ${applies}`]);
          expect(writes).toHaveLength(more === "" ? 1 : 2);
        } finally {
          driver.dispose();
        }
      },
    );

    it.each([
      { typed: "1", from: "" },
      { typed: "16 GiB", from: "" },
      { typed: "16 GiB", from: "memory__gte=8192&" },
    ])(
      "empties '$typed' typed over '$from' before scripts took over once it is removed elsewhere, though the reader is still in it",
      async ({ typed, from }) => {
        const id = "memory:gte";
        const { driver, provider, writes } = await openQuickFilter(
          "memory",
          from,
        );
        try {
          typeIn(findInput(id), typed);
          driver.hydrate();
          expect(findInput(id).value).toBe(typed);
          expect(writes).toHaveLength(1);

          provider.store.query.clear(["filter"]);
          flushSync();
          expect(document.activeElement).toBe(findInput(id));
          expect(readInput(id).value).toBe("");

          driver.leave();
          expect(readInput(id).value).toBe("");
          expect(listApplied(provider)).toEqual([]);
          expect(writes).toHaveLength(2);
        } finally {
          driver.dispose();
        }
      },
    );

    it("shows text as it is written where the reader left it before scripts took over", async () => {
      const id = "memory:gte";
      const { driver, writes } = await openQuickFilter("memory", "");
      try {
        typeIn(findInput(id), "1");
        findInput(id).blur();

        driver.hydrate();

        expect(readInput(id).value).toBe("1 MiB");
        expect(writes).toHaveLength(1);
      } finally {
        driver.dispose();
      }
    });

    it.each(["", "deployed__gte=2025-01-01&"])(
      "keeps the parts of a date half typed over '%s' before scripts took over",
      async (params) => {
        const id = "deployed:gte";
        const { driver } = await openQuickFilter("deployed", params);
        try {
          // jsdom cannot half type a date. A browser drops the parts typed as
          // anything is written to the input, even the nothing it reads as.
          // Chromium drops them too as an empty value drawn is taken off.
          const input = findInput(id);
          expect(input.getAttribute("value")).toBe(
            params === "" ? null : "2025-01-01",
          );
          typeIn(input, "");
          const written: string[] = [];
          Object.defineProperties(input, {
            validity: { value: { badInput: true } },
            value: { get: () => "", set: (value) => written.push(value) },
          });

          driver.hydrate();
          await tick();

          expect(readInput(id).invalid).toBe("true");
          expect(written).toEqual([]);
        } finally {
          driver.dispose();
        }
      },
    );

    it.each([
      { id: "memory:gte", text: "abc", from: "" },
      { id: "memory:gte", text: "abc", from: "8192" },
      // Half typed, a date reads as empty, and only the input says it does
      // not. Live, a browser tells of that where a value stood before it.
      { id: "deployed:gte", text: "", from: "" },
      { id: "deployed:gte", text: "", from: "2025-01-01" },
    ])(
      "says why '$text' in $id over '$from' does not apply, as where it is typed live",
      async ({ id, text, from }) => {
        const [field = "", operator] = id.split(":");
        const params = from === "" ? "" : `${field}__${operator}=${from}&`;
        /** Type the text, which jsdom cannot half type into a date. */
        const enter = (): void => {
          const input = findInput(id);
          if (field === "deployed") {
            Object.defineProperty(input, "validity", {
              value: { badInput: true },
            });
          }
          typeIn(input, text);
        };
        const live = await openQuickFilter(field, params, true);
        enter();
        live.driver.pressKey(null, { key: "Enter" });
        const told = readInput(id);
        live.driver.dispose();
        expect(told).toMatchObject({ value: text, invalid: "true" });

        const { driver, provider, writes } = await openQuickFilter(
          field,
          params,
        );
        try {
          enter();

          driver.hydrate();

          expect(readInput(id)).toEqual(told);
          expect(listApplied(provider)).toEqual(
            from === "" ? [] : [`${field} ${operator} ${from}`],
          );
          expect(writes).toEqual([]);
          expect(live.writes).toEqual([]);
        } finally {
          driver.dispose();
        }
      },
    );

    it("empties a filter edited before scripts took over once it is removed elsewhere", async () => {
      const provider = createBarProvider(createNavigation("").navigation);
      const driver = await mountServed(provider, {
        part: "Filters",
        primary: ["hostname", "status"],
      });
      const readText = () => driver.list("textbox").at(0)?.value;
      try {
        driver.type({ role: "textbox", name: "hostname contains" }, "alder");
        driver.press({ role: "checkbox", name: "deployed" });
        driver.hydrate();
        expect(readText()).toBe("alder");
        expect(listChecked(driver, "checkbox")).toEqual(["deployed"]);
        expect(listApplied(provider)).toHaveLength(2);

        driver.leave();
        provider.store.query.clear(["filter"]);
        flushSync();

        expect(readText()).toBe("");
        expect(listChecked(driver, "checkbox")).toEqual([]);
      } finally {
        driver.dispose();
      }
    });
  });

  it("breaks no accessibility rule, before scripts run and after", async () => {
    const render = await loadServerPage("renderMachinesPage");
    container.innerHTML = render({ provider: createAddressed() });
    expect(await listViolations(container)).toEqual([]);
    container.replaceChildren();

    page = mount(MachinesPage, {
      target: container,
      props: { provider: createFixtureProvider() },
    });
    flushSync();
    expect(await listViolations(container)).toEqual([]);
  });

  it("breaks no accessibility rule in the query parts, before scripts run and after", async () => {
    const render = await loadServerPage("renderQueryPage");
    container.innerHTML = render({
      provider: createFixtureProvider(
        createRequestNavigation({
          url: "https://example.test/machines?status=failed&q=web",
        }),
      ),
    });
    expect(await listViolations(container)).toEqual([]);
    container.replaceChildren();

    page = mount(QueryPage, {
      target: container,
      props: { provider: createFixtureProvider() },
    });
    flushSync();
    expect(await listViolations(container)).toEqual([]);
  });

  it("hydrates the other controls, whose links give way to buttons", async () => {
    const provider = createFixtureProvider(
      createRecordingNavigation({
        href: "/machines",
        params: "sort=name__asc&sort=cores__desc",
      }).navigation,
    );
    provider.store.selection.set(["m-1"]);
    const render = await loadServerPage("renderControlsPage");
    container.innerHTML = render({ provider });
    const served = readDrawing(container);
    expect(container.querySelectorAll("section a")).toHaveLength(4);
    expect(container.querySelector("select")).toBeNull();

    const apart = document.createElement("div");
    const afresh = mount(ControlsPage, { target: apart, props: { provider } });
    expect(readDrawing(apart)).toBe(served);
    unmount(afresh);

    page = hydrate(ControlsPage, { target: container, props: { provider } });
    expect(readDrawing(container)).toBe(served);
    flushSync();

    expect(container.querySelectorAll("section a")).toHaveLength(0);
    expect(container.querySelectorAll("section button")).toHaveLength(6);
    // Scripts run: the saved views draw their select and their commands.
    expect(container.querySelector("fieldset select")).not.toBeNull();
    expect(container.querySelector("fieldset.contrasted")).not.toBeNull();
  });

  it("breaks no accessibility rule in the other controls, before scripts run and after", async () => {
    const provider = createFixtureProvider(
      createRecordingNavigation({
        href: "/machines",
        params: "sort=name__asc",
      }).navigation,
    );
    provider.store.selection.set(["m-1"]);
    const render = await loadServerPage("renderControlsPage");
    container.innerHTML = render({ provider });
    expect(await listViolations(container)).toEqual([]);
    container.replaceChildren();

    page = mount(ControlsPage, { target: container, props: { provider } });
    flushSync();
    expect(await listViolations(container)).toEqual([]);
  });
});
