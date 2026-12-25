// @vitest-environment jsdom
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
  type ScenarioDriver,
} from "@canonical/dataviews-core/testing";
import { flushSync } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import { mountScenario, resetForm } from "../../../testing/index.js";

const RESETS = ["a press", "a script"] as const;

/** The machines of each collection, by a field only one of them has. */
const createProvider = (
  navigation: ReturnType<typeof createRecordingNavigation>["navigation"],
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

describe("a reset of the filters clears them", () => {
  let driver: ScenarioDriver | null = null;
  afterEach(() => {
    driver?.dispose();
    driver = null;
  });

  /** The filters over an address, hydrated from a server's page. */
  const mountFilters = async (field: string, params: string) => {
    const { navigation, writes } = createRecordingNavigation({
      params: `${params}page=1&size=50`,
    });
    const provider = createProvider(navigation, field);
    const page = await mountScenario({
      provider: provider as object as Parameters<
        typeof mountScenario
      >[0]["provider"],
      parts: [{ part: "Filters", primary: [field] }],
      messages: {},
      scripts: false,
    });
    driver = page;
    page.hydrate();
    const form = document.querySelector("form");
    if (form === null) throw new Error("the filters drew no form");
    const control = <TElement extends HTMLElement = HTMLInputElement>(
      id: string,
    ): TElement => {
      const found = form.querySelector<TElement>(`[data-control="${id}"]`);
      if (found === null) throw new Error(`the filters drew no ${id}`);
      return found;
    };
    return {
      form,
      page,
      writes,
      control,
      listApplied: () =>
        provider.store.query.state
          .get()
          .slice.filter.map(
            ({ field, operator, operands }) =>
              `${field} ${operator} ${operands.join()}`,
          ),
    };
  };

  it.each(
    RESETS.flatMap((by) =>
      [
        { field: "hostname", id: "hostname:0", params: "hostname__is=alder" },
        {
          field: "hostname",
          id: "hostname:0",
          params: "hostname__contains=example",
        },
        {
          field: "hostname",
          id: "hostname:0",
          params: "hostname__endsWith=com",
        },
        {
          field: "hostname",
          id: "hostname:0",
          params: "hostname__contains=example&hostname__contains=a",
        },
        {
          field: "hostname",
          id: "hostname:0",
          params: "hostname__contains=example&hostname__endsWith=com",
        },
        { field: "cores", id: "cores:gte", params: "cores__gte=4" },
        {
          field: "cores",
          id: "cores:gte",
          params: "cores__gte=4&name__contains=a",
        },
        { field: "memory", id: "memory:gte", params: "memory__gte=8192" },
        {
          field: "deployed",
          id: "deployed:gte",
          params: "deployed__gte=2025-01-01",
        },
        {
          field: "deployed",
          id: "deployed:lte",
          params: "deployed__gte=2025-01-01&deployed__lte=2026-01-01",
        },
      ].map((example) => ({ by, ...example })),
    ),
  )(
    "empties $id after $by, in one step, where $params applied",
    async ({ by, field, id, params }) => {
      const { form, page, writes, control, listApplied } = await mountFilters(
        field,
        `${params}&`,
      );
      expect(control(id).value).not.toBe("");
      const outside = document.activeElement;

      await resetForm(form, by);

      expect(listApplied()).toEqual([]);
      expect(writes).toEqual([["page=1&size=50", "push"]]);
      expect(page.list("textbox").filter(({ value }) => value)).toEqual([]);
      expect(control(id).value).toBe("");
      expect(document.activeElement).toBe(outside);
    },
  );

  it.each(
    RESETS.flatMap((by) => [
      { by, from: "Any", params: "", steps: 0 },
      { by, from: "Has a value", params: "owner__isSet=true&", steps: 1 },
      { by, from: "Has no value", params: "owner__isSet=false&", steps: 1 },
    ]),
  )("checks Any after $by, where '$from' was", async (example) => {
    const { form, page, writes, listApplied } = await mountFilters(
      "owner",
      example.params,
    );
    const listChosen = () =>
      page
        .list("radio")
        .filter(({ checked }) => checked === true)
        .map(({ name }) => name);
    expect(listChosen()).toEqual([example.from]);

    await resetForm(form, example.by);

    expect(listChosen()).toEqual(["Any"]);
    expect(listApplied()).toEqual([]);
    expect(writes).toHaveLength(example.steps);

    page.press({ role: "radio", name: "Has a value" });
    expect(listChosen()).toEqual(["Has a value"]);
    expect(listApplied()).toEqual(["owner isSet true"]);
  });

  it.each(RESETS)(
    "keeps the way of matching a reader chose after %s",
    async (by) => {
      const { form, writes, control } = await mountFilters("hostname", "");
      const select = control<HTMLSelectElement>("hostname:0:match");
      expect(select.value).toBe("contains");
      select.value = "endsWith";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      flushSync();

      await resetForm(form, by);
      expect(select.value).toBe("endsWith");
      await resetForm(form, by);
      expect(select.value).toBe("endsWith");
      expect(writes).toEqual([]);
    },
  );

  it.each(RESETS)(
    "drops what is typed and does not apply after %s",
    async (by) => {
      const { form, page, writes, control } = await mountFilters("memory", "");
      page.type({ role: "textbox", name: "memory from (MiB)" }, "much");
      const input = control("memory:gte");
      expect(input.getAttribute("aria-invalid")).toBe("true");

      await resetForm(form, by);

      expect(input.value).toBe("");
      expect(input.getAttribute("aria-invalid")).not.toBe("true");
      expect(form.querySelector(".feedback")?.textContent).toBe("");
      expect(writes).toEqual([]);
    },
  );

  it("empties a date half typed over one that applied after a press", async () => {
    const { form, control, listApplied } = await mountFilters(
      "deployed",
      "deployed__gte=2025-01-01&",
    );
    const input = control("deployed:gte");
    // jsdom cannot half type a date. A press on a reset button is told of
    // while the input still holds one.
    Object.defineProperty(input, "validity", { value: { badInput: true } });
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    flushSync();
    expect(listApplied()).toEqual(["deployed gte 2025-01-01"]);

    await resetForm(form, "a press");

    expect(input.value).toBe("");
    expect(listApplied()).toEqual([]);
  });

  it.each([
    { field: "hostname", params: "hostname__contains=example" },
    { field: "status", params: "status=deployed" },
    { field: "owner", params: "owner__isSet=true" },
    { field: "deployed", params: "deployed__gte=2025-01-01" },
  ])(
    "keeps $params where the application stops the reset",
    async ({ field, params }) => {
      const { form, writes, listApplied } = await mountFilters(
        field,
        `${params}&`,
      );
      const drawn = (): readonly unknown[] =>
        [...form.elements].map((element) =>
          element instanceof HTMLInputElement
            ? [element.value, element.checked]
            : null,
        );
      const before = { drawn: drawn(), applied: listApplied() };
      form.addEventListener("reset", (event) => event.preventDefault(), {
        once: true,
      });

      await resetForm(form, "a script");

      expect({ drawn: drawn(), applied: listApplied() }).toEqual(before);
      expect(writes).toEqual([]);
    },
  );

  it("keeps the filter that applied as a reader empties its field", async () => {
    const { form, page, control, listApplied } = await mountFilters(
      "hostname",
      "hostname__contains=example&",
    );
    page.type({ role: "textbox", name: "hostname contains" }, "");

    expect(control("hostname:0").value).toBe("");
    expect(listApplied()).toEqual(["hostname contains example"]);
    expect(form.querySelector(".feedback")?.textContent).not.toBe("");
  });
});
