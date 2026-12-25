// @vitest-environment jsdom
import {
  createArraySource,
  createDataViewsProvider,
  type Source,
} from "@canonical/dataviews-core";
import {
  createMachineSource,
  createRecordingNavigation,
  installPopoverStandIn,
  type Machine,
  machineCollection,
  type ScenarioDriver,
  storyMachines,
} from "@canonical/dataviews-core/testing";
import { flushSync, hydrate, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ControlsPage,
  createFixtureProvider,
  loadServerPage,
  mountScenario,
  type ScenarioSetup,
} from "../../../testing/index.js";

// jsdom leaves the focus on a control a stylesheet hides: each case asserts
// where the focus is, never that it left.
describe("scripts take over and keep the focus", () => {
  let driver: ScenarioDriver | null = null;
  let uninstallPopovers: () => void;
  beforeEach(() => {
    uninstallPopovers = installPopoverStandIn();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    driver?.dispose();
    driver = null;
    uninstallPopovers();
  });

  /** A provider over an address, which can say a page and a filter. */
  const createAddressed = (
    params: string,
    source: Source<Machine> = createMachineSource(),
  ): ScenarioSetup["provider"] =>
    createDataViewsProvider({
      collection: machineCollection,
      source,
      navigation: createRecordingNavigation({ href: "/machines", params })
        .navigation,
    }) as object as ScenarioSetup["provider"];

  /** A server's page of the parts, over an address, before scripts run. */
  const serve = async (
    provider: ScenarioSetup["provider"],
    parts: ScenarioSetup["parts"],
  ): Promise<ScenarioDriver> => {
    driver = await mountScenario({
      provider,
      parts,
      messages: {},
      scripts: false,
    });
    return driver;
  };

  describe.each(["the root's provider", "a provider of its own"])(
    "in a pagination over %s",
    (whose) => {
      it.each([
        {
          name: "hands the focus on 'Apply page size' to the size select",
          from: { role: "button", name: "Apply page size" },
          to: { role: "combobox", name: "Machines per page" },
        },
        {
          name: "hands the focus on 'Go to page' to the page select",
          from: { role: "button", name: "Go to page" },
          to: { role: "combobox", name: "Page" },
        },
        {
          name: "leaves the focus on a link, which stays",
          from: { role: "link", name: "Next page" },
          to: { role: "link", name: "Next page" },
        },
      ])("$name", async ({ from, to }) => {
        const provider = createAddressed("page=2&size=2");
        const page = await serve(provider, [
          {
            part: "Pagination",
            sizes: [2, 5],
            ...(whose === "the root's provider" ? {} : { provider }),
          },
        ]);
        page.focus(from);
        expect(page.readFocus()).toMatchObject(from);

        page.hydrate();

        expect(page.readFocus()).toMatchObject(to);
      });
    },
  );

  it("hands the focus on a page link, had since before scripts ran, to the page select once an answer takes the link away", async () => {
    const source = createArraySource({
      collection: machineCollection,
      rows: storyMachines.slice(0, 6),
    });
    const page = await serve(createAddressed("page=2&size=2", source), [
      { part: "Pagination", sizes: [2, 5] },
    ]);
    page.focus({ role: "link", name: "Next page" });
    page.hydrate();
    expect(page.readFocus()).toMatchObject({ role: "link", name: "Next page" });

    source.setRows(storyMachines.slice(0, 4));

    await vi.waitFor(() => {
      flushSync();
      expect(page.list("link").map(({ name }) => name)).not.toContain(
        "Next page",
      );
    });
    expect(page.readFocus()).toMatchObject({ role: "combobox", name: "Page" });
  });

  it("follows a field typed in under 'More filters', drawn elsewhere as its filter applies", async () => {
    const page = await serve(createAddressed("page=1&size=2"), [
      { part: "Filters", primary: ["status"] },
    ]);
    const more = document.querySelector("details");
    const field = document.querySelector<HTMLInputElement>(
      'details input[name="name__contains"]',
    );
    if (more === null || field === null) {
      throw new Error("the server drew no field under More filters");
    }
    more.open = true;
    field.focus();
    field.value = "web";

    page.hydrate();

    expect(field.isConnected).toBe(false);
    expect(page.readFocus()).toMatchObject({
      role: "textbox",
      name: "Host contains",
      value: "web",
    });
  });

  it("keeps the focus on a link in a shadow root the document cannot see into", async () => {
    const provider = createFixtureProvider(
      createRecordingNavigation({
        href: "/machines",
        params: "sort=name__asc&sort=cores__desc",
      }).navigation,
    );
    const host = document.createElement("div");
    document.body.append(host);
    const target = host.attachShadow({ mode: "closed" });
    target.innerHTML = (await loadServerPage("renderControlsPage"))({
      provider,
    });
    const link = target.querySelector<HTMLElement>(
      'a[data-control="cores:remove"]',
    );
    link?.focus();
    expect(target.activeElement).toBe(link);

    const page = hydrate(ControlsPage, { target, props: { provider } });
    flushSync();

    expect(target.activeElement).toBe(
      target.querySelector('button[data-control="cores:remove"]'),
    );
    unmount(page);
    host.remove();
  });

  it.each([
    {
      of: "a quick filter",
      control: "Match none of these instead",
      params: "status=running",
    },
    { of: "the narrow bar", control: "Filters", params: "" },
  ])(
    "hands the focus on '$control' in the bar's disclosure to the entry, past $of's own",
    async ({ control, params }) => {
      const page = await serve(createAddressed(params), [
        {
          part: "QueryBar",
          quickFilters: [{ field: "status", arrangement: "button" }],
        },
      ]);
      const disclosure = document.querySelector("details");
      disclosure?.setAttribute("open", "");
      const focused = [
        ...(disclosure?.querySelectorAll<HTMLElement>("summary, a") ?? []),
      ].find(({ textContent }) => textContent === control);
      if (focused === undefined) throw new Error("the disclosure lacks it");
      focused.focus();
      // A browser focuses nothing it does not show: a closed panel's button,
      // or, in a wide bar, the one that opens the sheet. jsdom does.
      const focus = HTMLElement.prototype.focus;
      vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (
        this: HTMLElement,
      ) {
        if (this.closest("[popover], .summary") === null) focus.call(this);
      });

      page.hydrate();

      expect(page.readFocus()).toMatchObject({
        role: "combobox",
        name: "Filter machines",
      });
    },
  );

  describe("in the query bar's sheet, opened before scripts ran", () => {
    /** The open sheet's controls of a role and name, but for its filters'. */
    const listInSheet = (selector: "a" | "button", name: string) =>
      [
        ...document.querySelectorAll<HTMLElement>(`dialog[open] ${selector}`),
      ].filter(
        (control) =>
          (control.getAttribute("aria-label") ?? control.textContent) ===
            name && control.closest("form") === null,
      );

    it.each([
      { from: "Remove Status is running", at: 0, of: 1 },
      { from: "Clear Cores", at: 0, of: 2 },
      { from: "Clear Cores", at: 1, of: 2 },
      { from: "Clear all", at: 0, of: 1 },
    ])(
      "keeps the focus on '$from', link $at of $of, as it becomes a button",
      async ({ from, at, of }) => {
        const page = await serve(
          createAddressed("status=running&cores__gte=x&cores__lte=y"),
          [{ part: "QueryBar" }],
        );
        document.querySelector("dialog")?.setAttribute("open", "");
        const links = listInSheet("a", from);
        expect(links).toHaveLength(of);
        links.at(at)?.focus();

        page.hydrate();

        const buttons = listInSheet("button", from);
        expect(buttons).toHaveLength(of);
        expect(document.activeElement).toBe(buttons.at(at));
      },
    );

    it("hands the focus on 'Apply filters' to the button that closes the sheet", async () => {
      const page = await serve(createAddressed("status=running"), [
        { part: "QueryBar" },
      ]);
      document.querySelector("dialog")?.setAttribute("open", "");
      listInSheet("button", "Apply filters").at(0)?.focus();
      expect(document.activeElement).toHaveProperty("type", "submit");

      page.hydrate();

      expect(document.activeElement).toHaveProperty("type", "button");
      expect(document.activeElement).toBe(
        document.querySelector("dialog[open] .footer > .results"),
      );
    });
  });
});
