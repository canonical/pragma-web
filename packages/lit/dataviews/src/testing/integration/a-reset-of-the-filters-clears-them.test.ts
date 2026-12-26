import {
  type AnyDataViewsProvider,
  createArraySource,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import {
  createMachineSource,
  createRecordingNavigation,
  machineCollection,
  pooledMachineCollection,
  pooledMachines,
} from "@canonical/dataviews-core/testing";
import { describe, expect, it, onTestFinished } from "vitest";
import {
  flushUpdates,
  mountScenario,
  type PageSetup,
  RESETS,
  resetForm,
} from "../../../testing/index.js";

type Navigation = ReturnType<typeof createRecordingNavigation>["navigation"];

/** The machines of each collection, by a field only one of them has. */
const createProvider = (
  navigation: Navigation,
  field: string,
): AnyDataViewsProvider =>
  field === "cores"
    ? createDataViewsProvider({
        collection: machineCollection,
        source: createMachineSource(),
        navigation,
      })
    : createDataViewsProvider({
        collection: pooledMachineCollection,
        source: createArraySource({
          collection: pooledMachineCollection,
          rows: pooledMachines,
        }),
        navigation,
      });

/** What each control shows, and whether it is ticked. */
const readControls = (form: HTMLFormElement): readonly string[] =>
  [...form.elements].flatMap((element) => {
    if (element instanceof HTMLInputElement) {
      return [`${element.value} ${element.checked}`];
    }
    return element instanceof HTMLSelectElement ? [element.value] : [];
  });

/** One field's filters over an address, hydrated from a server's page. */
const mountFilters = (field: string, params = "", count = 1) => {
  const { navigation, writes } = createRecordingNavigation({
    href: `/machines?${[params, "page=1&size=50"].filter(Boolean).join("&")}`,
  });
  const provider = createProvider(navigation, field);
  const page = mountScenario({
    provider: provider as object as PageSetup["provider"],
    parts: Array.from({ length: count }, () => ({
      part: "Filters",
      primary: [field],
    })),
    messages: {},
    scripts: false,
  });
  onTestFinished(() => page.dispose());
  page.hydrate();
  const element = document.querySelector("ds-data-views-filters");
  const form = element?.shadowRoot?.querySelector("form");
  if (element == null || form == null) {
    throw new Error("the filters drew no form");
  }
  const query = provider.store.query;
  return {
    element,
    form,
    page,
    query,
    writes,
    control: <TElement extends HTMLElement = HTMLInputElement>(
      id: string,
    ): TElement => {
      const found = form.querySelector<TElement>(`[data-control="${id}"]`);
      if (found === null) throw new Error(`the filters drew no ${id}`);
      return found;
    },
    listApplied: () =>
      query.state
        .get()
        .slice.filter.map(
          ({ field: of, operator, operands }) =>
            `${of} ${operator} ${operands.join()}`,
        ),
    listChecked: () =>
      ["radio", "checkbox"]
        .flatMap((role) => page.list(role))
        .filter(({ checked }) => checked === true)
        .map(({ name }) => name),
  };
};

const TYPED = [
  { field: "hostname", id: "hostname:0", params: "hostname__is=alder" },
  { field: "hostname", id: "hostname:0", params: "hostname__contains=exam" },
  { field: "hostname", id: "hostname:0", params: "hostname__endsWith=com" },
  {
    field: "hostname",
    id: "hostname:0",
    params: "hostname__contains=a&hostname__contains__1=exam",
  },
  {
    field: "hostname",
    id: "hostname:0",
    params: "hostname__contains=exam&hostname__endsWith=com",
  },
  { field: "cores", id: "cores:gte", params: "cores__gte=4&name__contains=a" },
  { field: "memory", id: "memory:gte", params: "memory__gte=8192" },
  {
    field: "deployed",
    id: "deployed:lte",
    params: "deployed__gte=2025-01-01&deployed__lte=2026-01-01",
  },
] as const;

describe("a reset of the filters clears them", () => {
  it.each(RESETS.flatMap((by) => TYPED.map((one) => ({ by, ...one }))))(
    "empties $id after $by, in one step, where $params applied",
    async ({ by, field, id, params }) => {
      const { form, page, writes, control, listApplied } = mountFilters(
        field,
        params,
      );
      expect(control(id).value).not.toBe("");
      expect(listApplied()).toHaveLength(new URLSearchParams(params).size);

      await resetForm(form, by);

      expect(listApplied()).toEqual([]);
      expect(writes.map(([, history]) => history)).toEqual(["push"]);
      expect(page.list("textbox").filter(({ value }) => value)).toEqual([]);
      expect(control(id).value).toBe("");
      if (field === "hostname") {
        expect(control<HTMLSelectElement>(`${id}:match`).value).toBe(
          "contains",
        );
      }
    },
  );

  it.each(
    RESETS.flatMap((by) => [
      { by, field: "owner", params: "", shows: ["Any"], steps: 0 },
      {
        by,
        field: "owner",
        params: "owner__isSet=true",
        shows: ["Any"],
        steps: 1,
      },
      {
        by,
        field: "owner",
        params: "owner__isSet=false",
        shows: ["Any"],
        steps: 1,
      },
      { by, field: "status", params: "", shows: [], steps: 0 },
      { by, field: "status", params: "status=deployed", shows: [], steps: 1 },
      {
        by,
        field: "status",
        params: "status__isNone=ready",
        shows: [],
        steps: 1,
      },
    ]),
  )(
    "leaves $shows checked of $field after $by, where '$params' applied",
    async ({ by, field, params, shows, steps }) => {
      const { form, writes, listApplied, listChecked } = mountFilters(
        field,
        params,
      );

      await resetForm(form, by);

      expect(listChecked()).toEqual(shows);
      expect(listApplied()).toEqual([]);
      expect(writes).toHaveLength(steps);

      await resetForm(form, by);

      expect(listChecked()).toEqual(shows);
      expect(writes).toHaveLength(steps);
    },
  );

  it.each(
    RESETS.flatMap((by) => [
      { by, field: "hostname", params: "hostname__is=alder" },
      { by, field: "deployed", params: "deployed__gte=2025-01-01" },
      { by, field: "owner", params: "owner__isSet=true" },
      { by, field: "status", params: "status=deployed" },
    ]),
  )(
    "brings back nothing the server drew after $by, where $params has gone since",
    async ({ by, field, params }) => {
      const { form, query, writes, listApplied } = mountFilters(field, params);
      const drawn = readControls(form);
      query.clear(["filter"]);
      flushUpdates(document);
      const cleared = readControls(form);
      expect(cleared).not.toEqual(drawn);

      await resetForm(form, by);

      expect(readControls(form)).toEqual(cleared);
      expect(listApplied()).toEqual([]);
      expect(writes).toHaveLength(1);
    },
  );

  it.each(RESETS)(
    "keeps the way of matching a reader chose after %s",
    async (by) => {
      const { form, writes, control } = mountFilters("hostname");
      const select = control<HTMLSelectElement>("hostname:0:match");
      const chosen = [...select.options]
        .map(({ value }) => value)
        .filter((value) => value !== "contains");
      for (const operator of chosen) {
        select.value = operator;
        select.dispatchEvent(new Event("change", { bubbles: true }));
        flushUpdates(document);

        await resetForm(form, by);
        await resetForm(form, by);

        expect(select.value).toBe(operator);
      }
      expect(writes).toEqual([]);
    },
  );

  it.each(RESETS)(
    "drops what is typed and does not apply after %s, and keeps the focus",
    async (by) => {
      const { element, form, page, writes, control } = mountFilters("memory");
      page.type({ role: "textbox", name: "memory from (MiB)" }, "much");
      const input = control("memory:gte");
      input.focus();
      expect(input.getAttribute("aria-invalid")).toBe("true");

      await resetForm(form, by);

      expect(input.value).toBe("");
      expect(input.getAttribute("aria-invalid")).toBe("false");
      expect(form.querySelector(".feedback")?.textContent).toBe("");
      expect(element.shadowRoot?.activeElement).toBe(input);
      expect(writes).toEqual([]);
    },
  );

  it.each(
    RESETS.flatMap((by) => [
      { by, field: "hostname", params: "hostname__endsWith=com" },
      { by, field: "status", params: "status=deployed" },
      { by, field: "owner", params: "owner__isSet=true" },
      { by, field: "deployed", params: "deployed__gte=2025-01-01" },
    ]),
  )(
    "changes nothing of $params where the application prevents $by",
    async ({ by, field, params }) => {
      const { element, form, writes, listApplied } = mountFilters(
        field,
        params,
      );
      const before = [readControls(form), listApplied()];
      // The last to hear of it.
      element.shadowRoot?.addEventListener("reset", (event) =>
        event.preventDefault(),
      );

      await resetForm(form, by);

      expect([readControls(form), listApplied()]).toEqual(before);
      expect(writes).toEqual([]);
    },
  );

  it.each(RESETS)(
    "clears after %s that goes no further than the form",
    async (by) => {
      const { form, listApplied, listChecked } = mountFilters(
        "status",
        "status=deployed",
      );
      form.addEventListener("reset", (event) => event.stopPropagation());

      await resetForm(form, by);

      expect(listChecked()).toEqual([]);
      expect(listApplied()).toEqual([]);
    },
  );

  it("clears once where two forms show one query", async () => {
    const { form, writes, listChecked } = mountFilters(
      "status",
      "status=deployed",
      2,
    );
    expect(listChecked()).toHaveLength(2);

    await resetForm(form, "a press");

    expect(listChecked()).toEqual([]);
    expect(writes).toHaveLength(1);
  });

  it("clears nothing once the filters have left the page", async () => {
    const { element, form, listApplied } = mountFilters(
      "status",
      "status=deployed",
    );
    form.addEventListener("reset", () => element.remove());

    await resetForm(form, "a press");

    expect(listApplied()).toEqual(["status isAny deployed"]);
  });

  it("keeps the filter that applied as a reader empties its field", () => {
    const { form, page, control, listApplied } = mountFilters(
      "hostname",
      "hostname__contains=exam",
    );

    page.type({ role: "textbox", name: "hostname contains" }, "");

    expect(control("hostname:0").value).toBe("");
    expect(listApplied()).toEqual(["hostname contains exam"]);
    expect(form.querySelector(".feedback")?.textContent).not.toBe("");
  });
});
