import {
  createArraySource,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import {
  createRecordingNavigation,
  installPopoverStandIn,
  pooledMachineCollection,
  pooledMachines,
} from "@canonical/dataviews-core/testing";
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
  onTestFinished,
} from "vitest";
import {
  flushUpdates,
  mountScenario,
  type PageSetup,
  RESETS,
  resetForm,
} from "../../../testing/index.js";

const WINDOW = "page=1&size=50";

/** The bar with one field's quick filter, open, on a server's page. */
const mountQuickFilter = (field: string, params = "") => {
  const { navigation, writes } = createRecordingNavigation({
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
      {
        part: "QueryBar",
        quickFilters: [{ field, arrangement: "button" }],
      },
    ],
    messages: {},
    scripts: false,
  });
  onTestFinished(() => page.dispose());
  page.hydrate();
  const root = document.querySelector("ds-data-views-query-bar")?.shadowRoot;
  root?.querySelector<HTMLElement>(".ds.filter-button")?.click();
  flushUpdates(document);
  const form = root?.querySelector<HTMLFormElement>(
    ".ds.data-views-quick-filter-form",
  );
  if (root == null || form == null) {
    throw new Error("the quick filter drew no form");
  }
  return {
    form,
    page,
    root,
    writes,
    control: (id: string): HTMLInputElement => {
      const found = form.querySelector<HTMLInputElement>(
        `[data-control="${id}"]`,
      );
      if (found === null) throw new Error(`the panel drew no ${id}`);
      return found;
    },
    listShown: () =>
      [...form.querySelectorAll("input")].flatMap(
        ({ type, value, checked, labels }) => {
          if (type === "text" || type === "date") return value ? [value] : [];
          return checked ? [labels?.item(0).textContent] : [];
        },
      ),
    listApplied: () =>
      provider.store.query.state
        .get()
        .slice.filter.map(
          ({ field: of, operator, operands }) =>
            `${of} ${operator} ${operands.join()}`,
        ),
  };
};

describe("a reset of a quick filter clears it", () => {
  let uninstall: () => void;
  beforeAll(() => {
    uninstall = installPopoverStandIn();
  });
  afterAll(() => uninstall());

  it.each(
    RESETS.flatMap((by) => [
      { by, field: "hostname", params: "hostname__contains=alder", shows: [] },
      {
        by,
        field: "hostname",
        params: "hostname__contains=alder&hostname__contains=com",
        shows: [],
      },
      { by, field: "memory", params: "memory__gte=8192", shows: [] },
      {
        by,
        field: "memory",
        params: "memory__gte=8192&memory__lte=65536",
        shows: [],
      },
      {
        by,
        field: "deployed",
        params: "deployed__gte=2025-01-01&deployed__lte=2026-01-01",
        shows: [],
      },
      { by, field: "pool", params: "pool=ex-pool-03", shows: [] },
      { by, field: "status", params: "status__isNone=ready", shows: [] },
      { by, field: "owner", params: "owner__isSet=true", shows: ["Any"] },
    ]),
  )(
    "clears $params after $by, in one step, and no other field",
    async ({ by, field, params, shows }) => {
      const { form, writes, listApplied, listShown } = mountQuickFilter(
        field,
        `${params}&tags=ex-gpu&q=a`,
      );
      expect(listShown()).not.toEqual(shows);

      await resetForm(form, by);

      expect(listShown()).toEqual(shows);
      expect(listApplied()).toEqual(["tags isAny ex-gpu"]);
      expect(writes).toEqual([[`q=a&tags=ex-gpu&${WINDOW}`, "push"]]);

      await resetForm(form, by);

      expect(listShown()).toEqual(shows);
      expect(writes).toHaveLength(1);
    },
  );

  it.each(
    RESETS.flatMap((by) => [
      { by, id: "memory:gte", typed: "much", isHalf: false },
      // jsdom cannot half type a date, which reads as empty.
      { by, id: "deployed:gte", typed: "", isHalf: true },
    ]),
  )(
    "drops what is typed in $id and does not read after $by, and keeps the focus",
    async ({ by, id, typed, isHalf }) => {
      const { form, page, root, writes, control } = mountQuickFilter(
        id.replace(":gte", ""),
      );
      const input = control(id);
      input.focus();
      Object.defineProperty(input, "validity", { value: { badInput: isHalf } });
      input.value = typed;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
      flushUpdates(document);
      expect(input.getAttribute("aria-invalid")).toBe("true");

      await resetForm(form, by);

      expect(input.value).toBe("");
      expect(input.hasAttribute("aria-invalid")).toBe(false);
      expect(form.querySelector(".error")).toBeNull();
      expect(root.activeElement).toBe(input);
      page.leave();
      expect(input.hasAttribute("aria-invalid")).toBe(false);
      expect(writes).toEqual([]);
    },
  );

  it.each(RESETS)(
    "lists every option again after %s, which empties their search",
    async (by) => {
      const { form, page, writes, control } = mountQuickFilter("pool");
      const all = page.list("checkbox").length;
      const search = control("pool:search");
      search.value = "pool-03";
      search.dispatchEvent(new Event("input", { bubbles: true }));
      flushUpdates(document);
      expect(page.list("checkbox")).toHaveLength(1);

      await resetForm(form, by);

      expect(search.value).toBe("");
      expect(page.list("checkbox")).toHaveLength(all);
      expect(writes).toEqual([]);
    },
  );

  it.each(RESETS)(
    "changes nothing where the application prevents %s",
    async (by) => {
      const { form, writes, listApplied, listShown } = mountQuickFilter(
        "owner",
        "owner__isSet=true",
      );
      form.addEventListener("reset", (event) => event.preventDefault());

      await resetForm(form, by);

      expect(listShown()).toEqual(["Has a value"]);
      expect(listApplied()).toEqual(["owner isSet true"]);
      expect(writes).toEqual([]);
    },
  );
});
