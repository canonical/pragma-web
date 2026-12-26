import {
  createArraySource,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import {
  createRecordingNavigation,
  installFakeClock,
  installPopoverStandIn,
  pooledMachineCollection,
  pooledMachines,
} from "@canonical/dataviews-core/testing";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";
import { mountScenario, type PageSetup } from "../../../testing/index.js";

const WINDOW = "page=1&size=50";

/** A server's page with one quick filter, whose panel a reader opened. */
const openPanel = async (field: string, params = "") => {
  const { navigation } = createRecordingNavigation({
    href: `/machines?${[params, WINDOW].filter(Boolean).join("&")}`,
  });
  const provider = createDataViewsProvider({
    collection: pooledMachineCollection,
    source: createArraySource({
      collection: pooledMachineCollection,
      rows: pooledMachines,
    }),
    navigation,
  });
  const page = mountScenario({
    provider: provider as object as PageSetup["provider"],
    parts: [
      { part: "QueryBar", quickFilters: [{ field, arrangement: "button" }] },
    ],
    messages: {},
    scripts: false,
  });
  onTestFinished(() => page.dispose());
  const root = document.querySelector("ds-data-views-query-bar")?.shadowRoot;
  root?.querySelector<HTMLElement>(".ds.filter-button")?.click();
  // The panel tells that it opened a moment later, and to no script yet.
  await page.settle();
  const panel = root?.querySelector<HTMLElement>(".ds.filter-button-panel");
  if (root == null || panel == null) {
    throw new Error("the quick filter drew no panel");
  }
  const reach = (selector: string): HTMLElement => {
    const found = panel.querySelector<HTMLElement>(selector);
    if (found === null) throw new Error(`the panel drew no ${selector}`);
    return found;
  };
  return {
    page,
    root,
    reach,
    /** What a control holds, by its name in the address. */
    field: (name: string) => reach(`[name=${name}]`) as HTMLInputElement,
    /** Start the scripts, and let the page draw. */
    takeOver: async () => {
      page.hydrate();
      await page.settle();
    },
    readAddress: () => {
      const address = navigation.read();
      return Object.fromEntries(
        [...address].filter(([name]) => !["page", "size"].includes(name)),
      );
    },
  };
};

describe("scripts take over an open quick filter", () => {
  let uninstall: () => void;
  beforeEach(() => {
    installFakeClock("every");
    uninstall = installPopoverStandIn();
  });
  afterEach(() => {
    uninstall();
    vi.useRealTimers();
  });

  it.each([
    {
      what: "a number left for the other bound",
      field: "memory",
      typed: { memory__gte: "8 GiB" },
      applied: { memory__gte: "8192" },
      focused: "[name=memory__lte]",
    },
    {
      what: "a date left for the other bound",
      field: "deployed",
      typed: { deployed__gte: "2025-06-01" },
      applied: { deployed__gte: "2025-06-01" },
      focused: "[name=deployed__lte]",
    },
    {
      what: "both bounds, left for the submit",
      field: "memory",
      typed: { memory__gte: "8 GiB", memory__lte: "64 GiB" },
      applied: { memory__gte: "8192", memory__lte: "65536" },
      focused: ".apply",
    },
    {
      what: "a panel's last text, left for the submit",
      field: "hostname",
      typed: { hostname__contains: "alder" },
      applied: { hostname__contains: "alder" },
      focused: ".apply",
    },
  ])("applies $what", async ({ field: of, typed, applied, focused }) => {
    const { field, reach, takeOver, readAddress } = await openPanel(of);
    for (const [name, text] of Object.entries(typed)) {
      field(name).value = text;
    }
    reach(focused).focus();

    await takeOver();

    expect(readAddress()).toEqual(applied);
    for (const [name, text] of Object.entries(typed)) {
      // A quantity shows with a space that does not break.
      expect(field(name).value.replace("\u00a0", " ")).toBe(text);
    }
  });

  it("removes an applied bound the reader emptied and left", async () => {
    const { field, takeOver, readAddress } = await openPanel(
      "memory",
      "memory__gte=8192&memory__lte=65536",
    );
    field("memory__gte").value = "";
    field("memory__lte").focus();

    await takeOver();

    expect(readAddress()).toEqual({ memory__lte: "65536" });
  });

  it("applies what was left, and what the reader is still typing only once they leave it", async () => {
    const { page, root, field, takeOver, readAddress } =
      await openPanel("memory");
    const from = field("memory__gte");
    from.value = "8192";
    field("memory__lte").value = "65536";
    from.focus();

    await takeOver();

    expect(root.activeElement).toBe(from);
    expect(from.value).toBe("8192");
    expect(readAddress()).toEqual({ memory__lte: "65536" });

    page.leave();
    await page.settle();

    expect(readAddress()).toEqual({
      memory__gte: "8192",
      memory__lte: "65536",
    });
  });

  it("applies nothing that does not read as a number, and says why once", async () => {
    const { page, field, takeOver, readAddress } = await openPanel(
      "memory",
      "memory__gte=8192",
    );
    const from = field("memory__gte");
    from.value = "lots";
    field("memory__lte").focus();

    await takeOver();

    expect(readAddress()).toEqual({ memory__gte: "8192" });
    expect(from.value).toBe("lots");
    expect(from.getAttribute("aria-invalid")).toBe("true");
    const reason = from
      .closest(".ds.data-views-quick-filter-typed")
      ?.querySelector(".error")?.textContent;
    expect(reason).toBeTruthy();

    page.leave();
    await page.settle();

    expect(
      page.readAnnouncements().filter((said) => said === reason),
    ).toHaveLength(1);
  });

  it.each([
    { field: "memory", first: "[name=memory__gte]" },
    { field: "hostname", first: "[name=hostname__is]" },
    { field: "owner", first: "input:checked" },
    { field: "pool", first: "[role=searchbox]" },
  ])(
    "hands the focus on the submit of $field, which goes, to the panel's first control",
    async ({ field, first }) => {
      const { root, reach, takeOver } = await openPanel(field);
      const submit = reach(".apply");
      submit.focus();
      expect(root.activeElement).toBe(submit);

      await takeOver();

      expect(submit.isConnected).toBe(false);
      expect(root.activeElement).toBe(reach(first));
    },
  );

  it("applies a text left for the submit, and hands the focus back to it", async () => {
    const { root, field, reach, takeOver, readAddress } =
      await openPanel("hostname");
    field("hostname__is").value = "alder.example.com";
    reach(".apply").focus();

    await takeOver();

    expect(readAddress()).toEqual({ hostname__is: "alder.example.com" });
    expect(root.activeElement).toBe(field("hostname__is"));
  });
});
