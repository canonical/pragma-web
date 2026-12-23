import { describe, expect, it } from "vitest";
import {
  buildFailedResult,
  buildPage,
  countExactly,
  createManualSource,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import type { KeyPress } from "../keyboard/index.js";
import { resolveLabels } from "../labels/index.js";
import type { BindingContext } from "../machine/index.js";
import { resolveMessages } from "../messages/index.js";
import {
  createMemoryNavigation,
  createRequestNavigation,
  type NavigationAdapter,
} from "../navigation/index.js";
import { createDataViewsProvider } from "../provider/index.js";
import type { Query } from "../query/index.js";
import type { Facet, SourceRefusal } from "../result/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import {
  createArraySource,
  declareCapabilities,
  type SourceCapabilities,
} from "../source/index.js";
import createQuickFilters from "./createQuickFilters.js";
import type { QuickFilter, QuickFiltersConfig } from "./types.js";

/** More zones than a panel lists without a search. */
const ZONES = Array.from({ length: 11 }, (_, at) => `zone-${at}`);

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "ready", "new"] },
    {
      field: "tags",
      kind: "choices",
      options: ["web", "db"],
      multiple: true,
    },
    { field: "zone", kind: "choices", options: ZONES },
    { field: "name", kind: "text" },
    { field: "cores", kind: "number" },
    {
      field: "memory",
      kind: "number",
      units: { base: "MiB", display: [{ symbol: "MiB", factor: 1 }] },
    },
    { field: "created", kind: "date" },
    { field: "owner", kind: "presence" },
  ],
});

const ROWS = ["alpha", "beta", "gamma"].map((name, at) => ({
  id: `m${at}`,
  name,
  status: ["failed", "ready", "new"].at(at),
  tags: ["web"],
  zone: ZONES.at(at),
  cores: at,
  created: `2025-01-0${at + 1}`,
  owner: at === 0,
}));

/** A choice that holds several, as words. */
const TAGS = { field: "tags", arrangement: "words" } as const;

/** Some fields as panels, beside the words. */
const PANELS: QuickFiltersConfig["fields"] = [
  { field: "status", arrangement: "button" },
  "zone",
  "cores",
  "owner",
];

/** Put quick filters over a provider, and read them by field. */
const drive = <
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  context: BindingContext<TFields, TRow>,
  fields: QuickFiltersConfig["fields"],
) => {
  const filters = createQuickFilters(context, { fields });
  const { query } = context.provider.store;
  let publications = 0;
  filters.state.subscribe(() => {
    publications += 1;
  });
  const findFilter = (field: string): QuickFilter => {
    const found = filters.state
      .get()
      .filters.find((filter) => filter.field === field);
    if (found === undefined) throw new Error(`no quick filter "${field}"`);
    return found;
  };
  return {
    filters,
    findFilter,
    readFocus: () => filters.state.get().focus,
    /** How often they published while something ran. */
    countPublications: (run: () => void): number => {
      publications = 0;
      run();
      return publications;
    },
    listFilter: () =>
      query.state
        .get()
        .slice.filter.map(({ field, operator, operands }) =>
          [field, operator, ...operands].join(" "),
        )
        .sort(),
    /** A choice's panel. */
    readPanel: (field: string) => {
      const filter = findFilter(field);
      if (!("options" in filter)) throw new Error(`"${field}" has no options`);
      return filter;
    },
    readInputs: (field: string) => {
      const filter = findFilter(field);
      if (!("inputs" in filter)) throw new Error(`"${field}" has no inputs`);
      return filter.inputs;
    },
    readWords: (field: string) => {
      const filter = findFilter(field);
      if (!("words" in filter)) throw new Error(`"${field}" has no words`);
      return filter.words;
    },
    press: (id: string, key: string, more: Partial<KeyPress> = {}) =>
      filters.press(id, {
        key,
        shift: false,
        modified: false,
        composing: false,
        caret: null,
        ...more,
      }),
  };
};

type FiltersConfig = {
  readonly fields?: QuickFiltersConfig["fields"];
  readonly navigation?: NavigationAdapter;
  readonly isObserved?: boolean;
  /** What the source can do; everything unless told otherwise. */
  readonly capabilities?: SourceCapabilities;
  readonly listRefusals?: (query: Query) => readonly SourceRefusal[];
};

/** Quick filters over three machines, at a query, and what they say. */
const createFilters = (
  params = "",
  {
    fields = ["status", TAGS, ...PANELS.slice(1), "name", "created"],
    navigation = createMemoryNavigation({ params }),
    isObserved = true,
    capabilities,
    listRefusals = () => [],
  }: FiltersConfig = {},
) => {
  const source = createArraySource({ collection: machines, rows: ROWS });
  const provider = createDataViewsProvider({
    collection: machines,
    source: {
      ...source,
      capabilities: capabilities ?? source.capabilities,
      listRefusals,
    },
    navigation,
  });
  // A server render reads, and observes nothing.
  if (navigation.spellHref === undefined) provider.observe();
  const said: string[] = [];
  const driven = drive(
    {
      provider,
      messages: resolveMessages({}),
      names: resolveLabels(machines, {}),
      announcer: { announce: (text) => void said.push(text) },
    },
    fields,
  );
  if (isObserved) driven.filters.observe();
  return { ...driven, provider, said };
};

/** The same rows, their zones listed by the source. */
const rowZones = createCollection({
  identify: readId,
  fields: [
    { field: "name", kind: "text" },
    { field: "zone", kind: "choices" },
  ],
});

const zones = createCollection({
  identify: readId,
  fields: [{ field: "zone", kind: "choices" }],
});
/** A panel over options only an answer brings. */
const createZones = () => {
  const source = createManualSource({
    capabilities: declareCapabilities(zones, {
      filter: { zone: ["isAny"] },
      facets: ["zone"],
      counts: { pageable: "exact", matched: "exact" },
    }),
  });
  const provider = createDataViewsProvider({
    collection: zones,
    source: source.source,
    facets: ["zone"],
  });
  provider.observe();
  const said: string[] = [];
  const driven = drive(
    {
      provider,
      messages: resolveMessages({}),
      names: resolveLabels(zones, {}),
      announcer: { announce: (text) => void said.push(text) },
    },
    ["zone"],
  );
  const stop = driven.filters.observe();
  const answer = (facet: Facet | undefined) =>
    source.readLatest().deliver({
      status: "succeeded",
      page: {
        ...buildPage([]),
        facets: facet === undefined ? {} : { zone: facet },
      },
    });
  const fail = () => source.readLatest().deliver(buildFailedResult("offline"));
  /** Answer with these zones, in this order. */
  const answerZones = (...listed: readonly string[]) =>
    answer({
      kind: "values",
      values: listed.map((value) => ({
        value,
        count: countExactly(1),
      })),
    });
  const { refresh } = provider;
  return { ...driven, said, stop, answer, answerZones, refresh, fail };
};

describe("createQuickFilters", () => {
  describe("the rules every machine keeps", () => {
    it("keeps the state where nothing it shows changed", () => {
      const made = createFilters("status=failed");
      const before = made.filters.state.get();
      const publications = made.countPublications(() => {
        made.provider.store.query.setSort([
          { field: "cores", direction: "asc" },
        ]);
        made.provider.refresh();
        made.filters.focused();
      });
      expect(publications).toBe(0);
      expect(made.filters.state.get()).toBe(before);
    });

    it("keeps each filter another one's change leaves alone", () => {
      const made = createFilters("status=failed");
      const cores = made.findFilter("cores");
      const [all, failed] = made.readWords("status");
      made.filters.choose("tags:word:string:web");
      expect(made.findFilter("cores")).toBe(cores);
      expect(made.readWords("status")[0]).toBe(all);
      expect(made.readWords("status")[1]).toBe(failed);
    });

    it("publishes once for one command", () => {
      const made = createFilters("zone=zone-0", { fields: PANELS });
      made.filters.arrive("zone:switch");
      // It writes the query, and moves focus off the switch.
      expect(
        made.countPublications(() =>
          made.filters.choose("zone:option:string:zone-0"),
        ),
      ).toBe(1);
      expect(made.readFocus()).not.toBeNull();
    });

    it("shows what moved while nobody observed, and says none of it", () => {
      const made = createFilters("", { isObserved: false });
      made.filters.state.get();
      made.provider.store.query.setPredicate({
        field: "status",
        operator: "isAny",
        operands: ["new"],
      });
      expect(made.countPublications(() => made.filters.observe())).toBe(1);
      expect(made.findFilter("status").applied).toBe(1);
      expect(made.readFocus()).toBeNull();
      expect(made.said).toEqual([]);
    });

    it("shares one subscription between observers, until the last stops", () => {
      const made = createFilters("", { isObserved: false });
      const stops = [made.filters.observe(), made.filters.observe()];
      const choose = (value: string) => () =>
        made.provider.store.query.setPredicate({
          field: "status",
          operator: "isAny",
          operands: [value],
        });
      stops.at(0)?.();
      expect(made.countPublications(choose("new"))).toBe(1);
      stops.at(1)?.();
      expect(made.countPublications(choose("ready"))).toBe(0);
    });

    it("keeps what is typed when its words or its fields change", () => {
      const made = createFilters("", { fields: ["cores"] });
      made.filters.type("cores:gte", "2");
      const names = resolveLabels(machines, { fields: { cores: "CPU" } });
      expect(made.countPublications(() => made.filters.update({ names }))).toBe(
        1,
      );
      expect(made.findFilter("cores").label).toBe("CPU");
      made.filters.update({ fields: ["name", "cores"] });
      expect(made.readInputs("cores").at(0)?.value).toBe("2");
      expect(
        made.countPublications(() =>
          made.filters.update({ fields: ["name", "cores"] }),
        ),
      ).toBe(0);
      const sheet: string[] = [];
      made.filters.update({
        messages: resolveMessages({ clauseAdded: () => "added" }),
        announcer: { announce: (text) => void sheet.push(text) },
      });
      made.press("cores:gte", "Enter");
      expect(sheet).toEqual(["added"]);
      expect(made.said).toEqual([]);
    });
  });

  describe("values as words", () => {
    it("replaces the value, says so, and shows all with none", () => {
      const made = createFilters("status=failed");
      const listCurrent = () =>
        made
          .readWords("status")
          .filter(({ current }) => current)
          .map(({ label }) => label);
      expect(made.readWords("status").map(({ label }) => label)).toEqual([
        "All",
        "failed",
        "ready",
        "new",
      ]);
      expect(listCurrent()).toEqual(["failed"]);
      made.filters.choose("status:word:string:ready");
      expect(made.listFilter()).toEqual(["status isAny ready"]);
      expect(made.said).toEqual(["Changed to status is ready. 1 item."]);
      // Current already: it changes nothing.
      made.filters.choose("status:word:string:ready");
      expect(made.said).toHaveLength(1);
      made.filters.choose("status:word:");
      expect(listCurrent()).toEqual(["All"]);
      expect(made.said.at(-1)).toBe("Removed status is ready. 3 items.");
    });

    it("toggles the values of a field that holds several", () => {
      const made = createFilters("tags=web");
      expect(made.findFilter("tags")).toMatchObject({ multiple: true });
      expect(made.readWords("tags")).toHaveLength(2);
      made.filters.choose("tags:word:string:db");
      expect(made.listFilter()).toEqual(["tags isAny web db"]);
      made.filters.choose("tags:word:string:web");
      expect(made.listFilter()).toEqual(["tags isAny db"]);
    });

    it("names the word of a value a none-of clause leaves out", () => {
      const made = createFilters("status__isNone=failed");
      expect(made.findFilter("status")).toMatchObject({
        applied: 1,
        appliedLabel: "none of 1",
        condition: "exclusion",
      });
      expect(
        made.readWords("status").map(({ excludedLabel }) => excludedLabel),
      ).toEqual([null, "failed, excluded", null, null]);
    });
  });

  describe("options in a panel", () => {
    it("ticks and unticks the values of its set", () => {
      const made = createFilters("", { fields: PANELS });
      const listChecked = () =>
        made
          .readPanel("status")
          .options.filter(({ checked }) => checked)
          .map(({ label }) => label);
      made.filters.choose("status:option:string:failed");
      made.filters.choose("status:option:string:new");
      expect(made.listFilter()).toEqual(["status isAny failed new"]);
      expect(listChecked()).toEqual(["failed", "new"]);
      made.filters.choose("status:option:string:failed");
      made.filters.choose("status:option:string:new");
      expect(made.listFilter()).toEqual([]);
      expect(made.readPanel("status").switch).toBeNull();
    });

    it("turns any-of into none-of and back", () => {
      const made = createFilters("status=failed", { fields: PANELS });
      const { legend } = made.readPanel("status");
      made.filters.choose("status:switch");
      expect(made.listFilter()).toEqual(["status isNone failed"]);
      expect(made.readPanel("status").legend).not.toBe(legend);
      made.filters.choose("status:switch");
      expect(made.listFilter()).toEqual(["status isAny failed"]);
      expect(made.readPanel("status").legend).toBe(legend);
    });

    it("searches past ten options, and says how many match", () => {
      const made = createFilters("", { fields: PANELS });
      expect(made.readPanel("status").search).toBeNull();
      expect(made.readPanel("zone")).toMatchObject({
        search: { id: "zone:search", text: "" },
        status: "",
      });
      made.filters.type("zone:search", " ZONE-1");
      const narrowed = made.readPanel("zone");
      expect(narrowed.options.map(({ label }) => label)).toEqual([
        "zone-1",
        "zone-10",
      ]);
      expect(narrowed.status).toBe("2 options");
      made.filters.type("zone:search", "nowhere");
      expect(made.readPanel("zone")).toMatchObject({
        options: [],
        emptyText: "No options",
        status: "No options",
      });
    });

    it("moves through the search and the options with Up and Down", () => {
      const made = createFilters("zone=zone-0", { fields: PANELS });
      expect(made.press("zone:search", "ArrowUp")).toBe(true);
      expect(made.readFocus()).toBeNull();
      expect(made.press("zone:search", "ArrowDown")).toBe(true);
      const first = { kind: "control", id: "zone:option:string:zone-0" };
      expect(made.readFocus()).toEqual(first);
      made.filters.focused();
      expect(made.readFocus()).toBeNull();
      expect(made.press("zone:option:string:zone-10", "ArrowDown")).toBe(true);
      expect(made.readFocus()).toBeNull();
      // Neither the switch nor any other key moves through them.
      expect(made.press("zone:switch", "ArrowDown")).toBe(false);
      expect(made.press("zone:search", "Enter")).toBe(false);
      expect(made.press("zone:search", "ArrowDown", { composing: true })).toBe(
        false,
      );
      expect(made.press("nowhere", "ArrowDown")).toBe(false);
    });

    it("offers no option where the source filters by neither set", () => {
      const made = createFilters("status=failed", {
        fields: PANELS,
        capabilities: declareCapabilities(machines, {
          filter: { status: ["isNone"] },
        }),
      });
      const readBoxes = () =>
        made
          .readPanel("status")
          .options.map(({ label, disabled }) => [label, disabled]);
      // Refused on arrival, the set does not stand: none-of is offered.
      expect(made.readPanel("status").legend).toContain("none");
      expect(readBoxes()).toEqual([
        ["failed", false],
        ["ready", false],
        ["new", false],
      ]);
      made.filters.update({ fields: PANELS });
      expect(made.readPanel("zone").options.at(0)?.disabled).toBe(true);
      made.filters.choose("zone:option:string:zone-0");
      expect(made.listFilter()).not.toContain("zone isAny zone-0");
      // Nor does focus rest on one, or a key reach it.
      made.filters.arrive("zone:option:string:zone-0");
      expect(made.press("zone:option:string:zone-0", "ArrowDown")).toBe(false);
    });
  });

  describe("options the server lists", () => {
    const VALUES: Facet = {
      kind: "values",
      values: [
        { value: "north", count: countExactly(4) },
        { value: "south", count: { kind: "unknown" } },
      ],
    };

    it("says they are loading, then how many came, with their counts", () => {
      const made = createZones();
      expect(made.readPanel("zone")).toMatchObject({
        options: [],
        emptyText: "Loading options",
        status: "Loading options",
      });
      made.answer(VALUES);
      expect(made.readPanel("zone")).toMatchObject({
        options: [
          { label: "north", count: "4" },
          { label: "south", count: null },
        ],
        emptyText: null,
        status: "2 options",
      });
    });

    it("says there are none where the answer brings none", () => {
      const made = createZones();
      made.answer(undefined);
      expect(made.readPanel("zone")).toMatchObject({
        emptyText: "No options",
        status: "No options",
      });
    });

    it("says there are none, not that they load, where the source fails", () => {
      const made = createZones();
      made.fail();
      expect(made.readPanel("zone")).toMatchObject({
        emptyText: "No options",
        status: "No options",
      });
    });

    it("keeps a value held that a later answer leaves out", () => {
      const made = createZones();
      made.answer(VALUES);
      made.filters.choose("zone:option:string:north");
      // Counted for another query, the counts wait for their own answer.
      expect(made.readPanel("zone").options.at(0)?.count).toBeNull();
      expect(made.said).toEqual([]);
      made.answer({ kind: "values", values: [] });
      expect(made.readPanel("zone").options).toMatchObject([
        { label: "north", checked: true, count: "0" },
      ]);
      expect(made.said).toEqual(["Added zone is north. 0 items."]);
    });

    it("never says words that still waited when the last observer left", () => {
      const made = createZones();
      made.answer(VALUES);
      made.filters.choose("zone:option:string:north");
      made.stop();
      made.filters.observe();
      made.answer(VALUES);
      expect(made.said).toEqual([]);
    });

    it("never says what a command did while nobody observed", () => {
      const made = createZones();
      made.answer(VALUES);
      made.stop();
      made.filters.choose("zone:option:string:north");
      made.answer(VALUES);
      made.filters.observe();
      made.refresh();
      made.answer(VALUES);
      expect(made.said).toEqual([]);
    });
  });

  describe("typed values", () => {
    it("applies on Enter or on leaving, and removes when emptied", () => {
      const made = createFilters("cores__gte=1");
      expect(made.readInputs("cores")).toMatchObject([
        { id: "cores:gte", label: "cores from", value: "1", fault: null },
        { id: "cores:lte", label: "cores to", value: "" },
      ]);
      made.filters.type("cores:lte", "2");
      expect(made.listFilter()).toEqual(["cores gte 1"]);
      expect(made.press("cores:lte", "Enter")).toBe(true);
      expect(made.listFilter()).toEqual(["cores gte 1", "cores lte 2"]);
      made.filters.type("cores:lte", "");
      made.filters.leave();
      expect(made.listFilter()).toEqual(["cores gte 1"]);
      // Emptied where nothing applied, or left as it was: nothing happens.
      made.filters.type("cores:lte", " ");
      made.filters.leave();
      made.filters.leave();
      expect(made.said).toHaveLength(2);
    });

    it("applies as focus arrives on another control", () => {
      const made = createFilters("", { fields: ["cores", "name"] });
      made.filters.arrive("cores:gte");
      made.filters.type("cores:gte", "2");
      made.filters.arrive("cores:gte");
      expect(made.listFilter()).toEqual([]);
      made.filters.arrive("name:contains");
      expect(made.listFilter()).toEqual(["cores gte 2"]);
      made.filters.leave();
      expect(made.said).toHaveLength(1);
    });

    it("applies as focus arrives on the panel itself", () => {
      const made = createFilters("", { fields: ["cores"] });
      made.filters.arrive("cores:gte");
      made.filters.type("cores:gte", "2");
      made.filters.arrive("cores:panel");
      expect(made.listFilter()).toEqual(["cores gte 2"]);
    });

    it("forgets what was typed in a filter no longer listed", () => {
      const made = createFilters("", { fields: ["cores", "name", "zone"] });
      made.filters.type("cores:gte", "x");
      made.press("cores:gte", "Enter");
      made.filters.type("name:is", "al");
      made.filters.type("zone:search", "1");
      made.filters.update({ fields: ["name"] });
      made.filters.update({ fields: ["cores", "name", "zone"] });
      expect(made.readInputs("cores").at(0)).toMatchObject({
        value: "",
        fault: null,
      });
      expect(made.readInputs("name")).toContainEqual(
        expect.objectContaining({ id: "name:is", value: "al" }),
      );
      expect(made.readPanel("zone").search?.text).toBe("");
    });

    it("drops what is typed on Escape, and lets the panel close", () => {
      const made = createFilters("cores__gte=1");
      made.filters.type("cores:gte", "5");
      expect(made.press("cores:gte", "Escape")).toBe(false);
      expect(made.readInputs("cores").at(0)?.value).toBe("1");
    });

    it("keeps what it cannot read, and says why until it changes", () => {
      const made = createFilters("");
      made.filters.type("cores:gte", "many");
      made.press("cores:gte", "Enter");
      const [invalid] = made.readInputs("cores");
      expect(invalid).toMatchObject({ value: "many" });
      expect(made.said).toEqual([invalid?.fault]);
      expect(invalid?.fault).toContain("Invalid:");
      expect(invalid?.fault).not.toContain("still applies");
      made.filters.type("cores:gte", "3");
      expect(made.readInputs("cores").at(0)?.fault).toBeNull();
      made.press("cores:gte", "Enter");
      made.filters.type("cores:gte", "many");
      made.press("cores:gte", "Enter");
      expect(made.said.at(-1)).toContain("still applies");
    });

    it("says a refusal of the source, and leaves the query alone", () => {
      const refusal: SourceRefusal = {
        part: "filter",
        code: "unsupported-combination",
        field: null,
        operator: null,
        reason: "too busy",
      };
      const made = createFilters("", {
        listRefusals: ({ slice }) => slice.filter.map(() => refusal),
      });
      made.filters.choose("status:word:string:new");
      expect(made.listFilter()).toEqual([]);
      expect(made.said).toHaveLength(1);
      expect(made.said.at(0)).toMatch(/too busy.*still applies/i);
    });

    it("says nothing for a value that applies already", () => {
      const made = createFilters("cores__gte=1");
      made.filters.type("cores:gte", "1");
      made.press("cores:gte", "Enter");
      expect(made.said).toEqual([]);
    });

    it("says how a value with units is typed", () => {
      const made = createFilters("", { fields: ["memory", "cores"] });
      expect(made.findFilter("memory")).toMatchObject({
        hint: "Number, in MiB",
      });
      expect(made.findFilter("cores")).toMatchObject({ hint: null });
    });

    it("takes half a date for no date yet, not for a removal", () => {
      const made = createFilters("created__gte=2025-01-02");
      made.filters.type("created:gte", "", false);
      made.filters.leave();
      expect(made.listFilter()).toEqual(["created gte 2025-01-02"]);
      expect(made.readInputs("created").at(0)?.fault).not.toBeNull();
      expect(made.said).toHaveLength(1);
    });

    it("offers each operator of a text, by its phrase", () => {
      const made = createFilters("");
      expect(made.readInputs("name").map(({ operator }) => operator)).toContain(
        "contains",
      );
      made.filters.type("name:contains", "al");
      made.press("name:contains", "Enter");
      expect(made.listFilter()).toEqual(["name contains al"]);
    });
  });

  describe("a presence", () => {
    it("asks for a value, for none, or for neither", () => {
      const made = createFilters("");
      const readCurrent = () => {
        const filter = made.findFilter("owner");
        return "choices" in filter
          ? filter.choices.find(({ current }) => current)?.id
          : null;
      };
      expect(readCurrent()).toBe("owner:any");
      made.filters.choose("owner:set");
      expect(made.listFilter()).toEqual(["owner isSet true"]);
      made.filters.choose("owner:unset");
      expect(readCurrent()).toBe("owner:unset");
      made.filters.choose("owner:any");
      expect(made.listFilter()).toEqual([]);
    });

    it("offers nothing the source cannot filter by", () => {
      const made = createFilters("", {
        fields: ["owner"],
        capabilities: declareCapabilities(machines, {}),
      });
      expect(made.findFilter("owner")).toMatchObject({
        choices: [],
        emptyText: "No options",
      });
    });
  });

  describe("focus after a control goes", () => {
    it("takes the place a control had last, not the one it was reached at", () => {
      const made = createZones();
      made.answerZones("north", "south", "east", "west");
      made.filters.arrive("zone:option:string:west");
      made.refresh();
      made.answerZones("west", "north", "south", "east");
      made.refresh();
      made.answerZones("north", "south", "east");
      expect(made.readFocus()).toMatchObject({
        id: "zone:option:string:north",
      });
    });

    it("moves a request on from a control that goes while it waits", () => {
      const made = createZones();
      made.answerZones("north", "south", "east");
      made.filters.arrive("zone:option:string:north");
      made.press("zone:option:string:north", "ArrowDown");
      expect(made.readFocus()).toMatchObject({
        id: "zone:option:string:south",
      });
      made.refresh();
      made.answerZones("north", "east");
      expect(made.readFocus()).toMatchObject({ id: "zone:option:string:east" });
      made.filters.update({ fields: [] });
      expect(made.readFocus()).toBeNull();
    });

    it("keeps a request to another control as the one focused goes", () => {
      const made = createZones();
      made.answerZones("north", "south", "east");
      made.filters.arrive("zone:option:string:south");
      made.press("zone:option:string:south", "ArrowUp");
      made.refresh();
      made.answerZones("north", "east");
      expect(made.readFocus()).toMatchObject({
        id: "zone:option:string:north",
      });
    });

    it("moves on from an option that goes as focus reaches it", () => {
      const source = createArraySource({ collection: rowZones, rows: ROWS });
      const provider = createDataViewsProvider({
        collection: rowZones,
        source,
        facets: ["zone"],
      });
      provider.observe();
      const made = drive(
        {
          provider,
          messages: resolveMessages({}),
          names: resolveLabels(rowZones, {}),
          announcer: { announce: () => {} },
        },
        ["name", "zone"],
      );
      made.filters.observe();
      made.filters.type("name:contains", "alpha");
      made.filters.arrive("zone:option:string:zone-2");
      expect(made.readPanel("zone").options.map(({ label }) => label)).toEqual([
        "zone-0",
      ]);
      expect(made.readFocus()).toMatchObject({ id: "zone:panel" });
    });

    it("moves to the control that takes its place, or the one before", () => {
      const made = createFilters("status=failed", { fields: PANELS });
      made.filters.arrive("status:switch");
      made.filters.choose("status:option:string:new");
      expect(made.readFocus()).toBeNull();
      made.filters.choose("status:option:string:new");
      made.filters.choose("status:option:string:failed");
      expect(made.readFocus()).toEqual({
        kind: "control",
        id: "status:option:string:new",
      });
    });

    it("falls back to the panel when nothing stands at its place", () => {
      const made = createFilters("", { fields: ["zone"] });
      made.filters.arrive("zone:option:string:zone-9");
      // Nowhere it knows, so what it held stands.
      made.filters.arrive("nowhere");
      made.filters.type("zone:search", "nowhere");
      expect(made.readFocus()).toEqual({ kind: "control", id: "zone:panel" });
    });

    it("moves nothing for a control focus left before it went", () => {
      const made = createFilters("", { fields: ["zone"] });
      made.filters.arrive("zone:option:string:zone-9");
      made.filters.leave();
      made.filters.type("zone:search", "nowhere");
      expect(made.readFocus()).toBeNull();
    });

    it("asks for none when it is observed again", () => {
      const made = createFilters("", { fields: ["zone"], isObserved: false });
      const stop = made.filters.observe();
      made.filters.arrive("zone:option:string:zone-9");
      made.filters.type("zone:search", "nowhere");
      stop();
      made.filters.observe();
      expect(made.readFocus()).toBeNull();
    });

    it("holds no control from before it was observed again", () => {
      const made = createFilters("", { fields: ["zone"], isObserved: false });
      const stop = made.filters.observe();
      made.filters.arrive("zone:option:string:zone-9");
      stop();
      made.filters.observe();
      made.filters.type("zone:search", "nowhere");
      expect(made.readFocus()).toBeNull();
    });

    it("goes with a filter that is no longer listed", () => {
      const made = createFilters("");
      made.filters.arrive("cores:gte");
      made.filters.update({ fields: ["status"] });
      expect(made.readFocus()).toBeNull();
    });
  });

  describe("a page without scripts", () => {
    const createServerFilters = (url: string) =>
      createFilters("", {
        fields: ["status", ...PANELS.slice(1), "name"],
        navigation: createRequestNavigation({ url }),
        isObserved: false,
      });

    it("links each word to the query it makes, until it is observed", () => {
      const made = createServerFilters("/m?status=failed&cores__gte=1&page=2");
      const listHrefs = () => made.readWords("status").map(({ href }) => href);
      const [all, failed, ready] = listHrefs();
      expect(all).not.toContain("status");
      expect(failed).toContain("status=failed");
      expect(ready).toContain("status=ready");
      made.filters.observe();
      expect(new Set(listHrefs())).toEqual(new Set([null]));
    });

    it("carries the rest of the query in each panel's form", () => {
      const made = createServerFilters(
        "/m?status=failed&cores__gte=1&cores__gte__1=2&owner__isSet=true&size=50",
      );
      const readForm = (field: string) => {
        const filter = made.findFilter(field);
        if (filter.arrangement !== "button") return null;
        return filter.hidden?.map(({ name, value }) => `${name}=${value}`);
      };
      const cores = readForm("cores");
      expect(cores).toContain("status=failed");
      expect(cores).toContain("cores__gte__1=2");
      expect(cores).not.toContain("cores__gte=1");
      expect(made.readInputs("cores").at(0)?.name).toBe("cores__gte");
      expect(made.readPanel("zone").options.at(0)?.name).toBe("zone");
      expect(made.findFilter("owner")).toMatchObject({
        choices: [
          { name: "owner__isSet", value: "" },
          { value: "true", current: true },
          { value: "false" },
        ],
      });
      made.filters.observe();
      expect(readForm("cores")).toBeUndefined();
    });

    it("names nothing where the query has no address", () => {
      const made = createFilters("", { fields: PANELS, isObserved: false });
      expect(made.findFilter("cores")).toMatchObject({
        hidden: null,
        inputs: [{ name: null }, { name: null }],
      });
    });
  });

  it("throws for typing in a control that does not stand", () => {
    const made = createFilters("");
    expect(() => made.filters.type("nowhere", "a")).toThrow(
      'no control "nowhere"',
    );
    made.filters.choose("nowhere");
    made.filters.choose("cores:gte");
    expect(made.listFilter()).toEqual([]);
  });
});
