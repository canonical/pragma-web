// @vitest-environment jsdom
import {
  createArraySource,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import {
  createRecordingNavigation,
  installPopoverStandIn,
  pooledMachineCollection,
  pooledMachines,
  type ScenarioDriver,
} from "@canonical/dataviews-core/testing";
import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  mountScenario,
  resetForm,
  type ScenarioSetup,
} from "../../../testing/index.js";

/** Who resets a form. */
const RESETS = ["a press", "a script"] as const;
type ResetBy = (typeof RESETS)[number];

/** The two parts that edit a field, each over one field. */
const PARTS: Readonly<
  Record<string, (field: string) => ScenarioSetup["parts"][number]>
> = {
  "the quick filters": (field) => ({
    part: "QueryBar",
    quickFilters: [{ field, arrangement: "button" }],
  }),
  "the filters": (field) => ({ part: "Filters", primary: [field] }),
};

describe("a form's reset shows what applies", () => {
  let uninstallPopovers: () => void;
  let driver: ScenarioDriver | null = null;
  /** The form of the application's own that holds the part. */
  const form = document.createElement("form");
  beforeEach(() => {
    uninstallPopovers = installPopoverStandIn();
    document.body.append(form);
  });
  afterEach(() => {
    driver?.dispose();
    driver = null;
    form.remove();
    uninstallPopovers();
  });

  /**
   * A part in a form, hydrated from a server's page with no address. The form
   * may be given to it only once it is drawn.
   */
  const mountInForm = async (
    where: string,
    field: string,
    params: string,
    isGivenLater = false,
  ): Promise<{
    readonly page: ScenarioDriver;
    readonly writes: readonly unknown[];
    readonly listApplied: () => readonly string[];
  }> => {
    const { navigation, writes } = createRecordingNavigation({
      params: `${params}page=1&size=50`,
    });
    const provider = createDataViewsProvider({
      collection: pooledMachineCollection,
      source: createArraySource({
        collection: pooledMachineCollection,
        rows: pooledMachines,
      }),
      navigation,
    });
    const page = await mountScenario({
      provider: provider as object as ScenarioSetup["provider"],
      parts: [PARTS[where]?.(field) ?? { part: "Filters" }],
      messages: {},
      scripts: false,
    });
    driver = page;
    const drawn = document.querySelector("body > div");
    if (drawn === null) throw new Error("the server drew no page");
    if (!isGivenLater) form.append(drawn);
    page.hydrate();
    if (isGivenLater) form.append(drawn);
    // The chip of a filter that applies has a part of that name before it.
    const button = page
      .list("button")
      .findLast(({ name }) => name?.startsWith(field));
    if (where === "the quick filters" && button !== undefined) {
      page.press(button);
    }
    return {
      page,
      writes,
      listApplied: () =>
        provider.store.query.state
          .get()
          .slice.filter.flatMap(({ operands }) => operands.map(String)),
    };
  };

  /**
   * Reset the form that owns the part's controls, which is one of its own
   * for the filters.
   */
  const reset = async (by: ResetBy): Promise<void> => {
    const owner = form.querySelector("input")?.form;
    if (owner == null) throw new Error("no form owns the part's controls");
    await resetForm(owner, by);
  };

  it.each(
    Object.keys(PARTS).flatMap((where) =>
      RESETS.flatMap((by) => [
        { where, by, applied: [], wrote: 0 },
        { where, by, applied: ["deployed"], wrote: 1 },
      ]),
    ),
  )(
    "ticks the options that apply in $where after $by, where $applied did",
    async ({ where, by, applied, wrote }) => {
      const { page, writes, listApplied } = await mountInForm(
        where,
        "status",
        applied.map((option) => `status=${option}&`).join(""),
      );
      const listTicked = () =>
        page
          .list("checkbox")
          .filter(({ checked }) => checked === true)
          .map(({ name }) => name);
      expect(listTicked()).toEqual(applied);
      expect(page.list("checkbox")).toHaveLength(5);

      await reset(by);

      expect(listTicked()).toEqual([]);
      expect(listApplied()).toEqual([]);
      expect(writes).toHaveLength(wrote);

      page.press({ role: "checkbox", name: "ready" });
      expect(listTicked()).toEqual(["ready"]);
      expect(listApplied()).toEqual(["ready"]);
      expect(writes).toHaveLength(wrote + 1);
    },
  );

  it.each(
    RESETS.flatMap((by) => [
      { by, field: "hostname", applied: "", wrote: 0 },
      { by, field: "hostname", applied: "hostname__contains=alder", wrote: 1 },
      { by, field: "memory", applied: "memory__gte=8192", wrote: 1 },
    ]),
  )(
    "shows the value that applies in the $field quick filter after $by, where '$applied' did",
    async ({ by, field, applied, wrote }) => {
      const { page, writes, listApplied } = await mountInForm(
        "the quick filters",
        field,
        applied === "" ? "" : `${applied}&`,
      );
      const listShown = () =>
        page
          .list("textbox")
          .map(({ value }) => value)
          .filter((value) => value !== "");
      expect(listShown()).toHaveLength(wrote);

      await reset(by);

      expect(listShown()).toEqual([]);
      expect(listApplied()).toEqual([]);
      expect(writes).toHaveLength(wrote);
    },
  );

  it.each([
    { applied: "", wrote: 0 },
    { applied: "deployed__gte=2025-01-01&", wrote: 1 },
  ])(
    "empties a date half typed over '$applied' after a press, and says nothing is wrong",
    async ({ applied, wrote }) => {
      const { writes, listApplied } = await mountInForm(
        "the quick filters",
        "deployed",
        applied,
      );
      const input = form.querySelector<HTMLInputElement>(
        'input[data-control="deployed:gte"]',
      );
      if (input === null) throw new Error("the panel has no date input");
      // jsdom cannot half type a date. A press on a reset button is told of
      // while the input still holds one.
      Object.defineProperty(input, "validity", { value: { badInput: true } });
      input.value = "";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      flushSync();

      await reset("a press");

      expect(input.value).toBe("");
      expect(input.getAttribute("aria-invalid")).toBeNull();
      expect(listApplied()).toEqual([]);
      expect(writes).toHaveLength(wrote);
    },
  );

  it.each(
    RESETS.flatMap((by) => [
      { by, from: "Any", params: "", wrote: 0 },
      { by, from: "Has a value", params: "owner__isSet=true&", wrote: 1 },
      { by, from: "Has no value", params: "owner__isSet=false&", wrote: 1 },
    ]),
  )(
    "checks Any in the presence quick filter after $by, where '$from' was",
    async ({ by, from, params, wrote }) => {
      const { page, writes, listApplied } = await mountInForm(
        "the quick filters",
        "owner",
        params,
      );
      const listChosen = () =>
        page
          .list("radio")
          .filter(({ checked }) => checked === true)
          .map(({ name }) => name);
      expect(listChosen()).toEqual([from]);

      await reset(by);

      expect(listChosen()).toEqual(["Any"]);
      expect(listApplied()).toEqual([]);
      expect(writes).toHaveLength(wrote);

      page.press({ role: "radio", name: "Has a value" });
      expect(listChosen()).toEqual(["Has a value"]);
      expect(listApplied()).toEqual(["true"]);
      expect(writes).toHaveLength(wrote + 1);
    },
  );

  it.each(RESETS)(
    "clears a quick filter whose form was given to it once drawn after %s that goes no further than the form",
    async (by) => {
      const { writes, listApplied } = await mountInForm(
        "the quick filters",
        "owner",
        "owner__isSet=true&",
        true,
      );
      form.addEventListener("reset", (event) => event.stopPropagation(), {
        once: true,
      });

      await reset(by);

      expect(listApplied()).toEqual([]);
      expect(writes).toHaveLength(1);
    },
  );

  it("keeps the presence that applies where the application prevents the reset", async () => {
    const { page, writes, listApplied } = await mountInForm(
      "the quick filters",
      "owner",
      "owner__isSet=true&",
    );
    form.addEventListener("reset", (event) => event.preventDefault(), {
      once: true,
    });

    await reset("a script");

    expect(
      page.list("radio").find(({ checked }) => checked === true)?.name,
    ).toBe("Has a value");
    expect(listApplied()).toEqual(["true"]);
    expect(writes).toEqual([]);
  });

  it.each(RESETS)(
    "lists every option again after %s empties the search of a quick filter",
    async (by) => {
      const { page, writes } = await mountInForm(
        "the quick filters",
        "pool",
        "",
      );
      const search = page.list("searchbox").at(0);
      if (search === undefined) throw new Error("the panel has no search");
      const all = page.list("checkbox").length;
      page.type(search, "pool-03");
      expect(page.list("checkbox")).toHaveLength(1);

      await reset(by);

      expect(page.list("searchbox").at(0)?.value).toBe("");
      expect(page.list("checkbox")).toHaveLength(all);
      expect(writes).toEqual([]);
    },
  );
});
