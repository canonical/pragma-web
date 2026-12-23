import { describe, expect, it } from "vitest";
import {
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
} from "../navigation/index.js";
import { createDataViewsProvider } from "../provider/index.js";
import type { Predicate, Query } from "../query/index.js";
import type { SourceRefusal } from "../result/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import { createArraySource, declareCapabilities } from "../source/index.js";
import createQueryBar from "./createQueryBar.js";
import type { QueryBar, QueryBarConfig } from "./types.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "ready", "new"] },
    { field: "pool", kind: "choices", options: ["east", "west"] },
    { field: "name", kind: "text" },
    { field: "cores", kind: "number" },
    { field: "owner", kind: "presence" },
    {
      field: "memory",
      kind: "number",
      units: {
        base: "MiB",
        display: [
          { symbol: "MiB", factor: 1 },
          { symbol: "GiB", factor: 1024 },
        ],
      },
    },
    { field: "created", kind: "date" },
  ],
});

const ROWS = ["alpha", "beta", "gamma", "delta", "omega"].map((name, at) => ({
  id: `m${at}`,
  name,
  status: ["failed", "ready", "new"].at(at % 3),
  pool: ["east", "west"].at(at % 2),
  cores: at,
  owner: at % 2 === 0,
  memory: 512 * at,
  created: `2025-01-0${at + 1}`,
}));

const STATUS = "status__isAny__0";
const POOL = "pool__isAny__0";
const NAME = "name__contains__0";
const RANGE = "cores__range";

/** A key press on a control without text, unless told otherwise. */
const pressOf = (key: string, more: Partial<KeyPress> = {}): KeyPress => ({
  key,
  shift: false,
  modified: false,
  composing: false,
  caret: null,
  ...more,
});

/** Put a bar over a provider, and read it by what a reader sees. */
const drive = <
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  context: BindingContext<TFields, TRow>,
  config?: QueryBarConfig,
) => {
  const bar = createQueryBar(context, config);
  const { query } = context.provider.store;
  let publications = 0;
  bar.state.subscribe(() => {
    publications += 1;
  });
  const readState = () => bar.state.get();
  const readOpen = () =>
    readState().clauses.find(({ entry }) => entry !== null) ?? null;
  return {
    bar,
    readState,
    readOpen,
    /** How often it published while something ran. */
    countPublications: (run: () => void): number => {
      publications = 0;
      run();
      return publications;
    },
    listLabels: () => readState().clauses.map(({ label }) => label),
    listFilter: () =>
      query.state
        .get()
        .slice.filter.map(({ field, operator, operands }) =>
          [field, operator, ...operands].join(" "),
        )
        .sort(),
    listOptions: () => {
      const { suggestions } = readState();
      return "options" in suggestions
        ? suggestions.options.map(({ label }) => label)
        : [];
    },
    readHighlighted: () => {
      const { suggestions } = readState();
      return "options" in suggestions ? suggestions.highlighted : null;
    },
    /** Move focus where the bar asks, as a binding does. */
    follow: (): string => {
      const { focus } = readState();
      const id = focus?.kind === "control" ? focus.id : "nowhere";
      bar.arrive(id);
      bar.focused();
      return id;
    },
    /** Press a key where the open entry is, or in the bar's own. */
    press: (key: string, more: Partial<KeyPress> = {}): boolean =>
      bar.press(
        readOpen()?.entry?.id ?? "entry",
        pressOf(key, { caret: "both", ...more }),
      ),
    /** Type where the open entry is, or in the bar's own. */
    type: (text: string): void =>
      bar.type(readOpen()?.entry?.id ?? "entry", text),
  };
};

/** A bar over five machines, at a query, and everything it says. */
const createBar = (
  params = "",
  {
    isObserved = true,
    listRefusals = () => [],
    ...config
  }: QueryBarConfig & {
    readonly isObserved?: boolean;
    readonly listRefusals?: (query: Query) => readonly SourceRefusal[];
  } = {},
) => {
  const navigation = createMemoryNavigation({ params });
  const provider = createDataViewsProvider({
    collection: machines,
    source: {
      ...createArraySource({
        collection: machines,
        rows: ROWS,
        searchFields: ["name"],
      }),
      listRefusals,
    },
    navigation,
  });
  provider.observe();
  const said: string[] = [];
  const context = {
    provider,
    messages: resolveMessages({}),
    names: resolveLabels(machines, {}),
    announcer: { announce: (text: string) => void said.push(text) },
  };
  const driven = drive(context, config);
  if (isObserved) driven.bar.observe();
  return { ...driven, provider, context, navigation, said };
};

/** Why a source that is asked too much answers nothing. */
const REFUSAL: SourceRefusal = {
  part: "filter",
  code: "unsupported-combination",
  field: null,
  operator: null,
  reason: "too busy",
};

/** A bar whose source refuses any other query once told to. */
const createRefusingBar = (params: string) => {
  let only: string | null = null;
  const made = createBar(params, {
    listRefusals: ({ slice }) =>
      only === null || only === JSON.stringify(slice) ? [] : [REFUSAL],
  });
  return {
    ...made,
    refuse: () => {
      made.said.length = 0;
      only = JSON.stringify(made.provider.store.query.state.get().slice);
    },
  };
};

/** Open a part of a chip, with focus in its entry. */
const openPart = (made: ReturnType<typeof createBar>, partId: string) => {
  made.bar.edit(partId);
  return made.follow();
};

const anyStatus = (status: string): Predicate => ({
  field: "status",
  operator: "isAny",
  operands: [status],
});

/** Two chips, and the second one's operator being edited. */
const createEditedBar = () => {
  const made = createBar("status=failed&pool=east");
  openPart(made, `${POOL}:operator`);
  return made;
};

/** Presets of the cores field: one over a bound, one the source refuses. */
const PRESETS: QueryBarConfig["presets"] = {
  cores: [
    { label: "Many", resolve: () => ({ operator: "gte", operands: [3] }) },
  ],
};
const REFUSED: QueryBarConfig["presets"] = {
  cores: [
    {
      label: "Odd",
      resolve: () => ({ operator: "contains", operands: ["1"] }),
    },
  ],
};

describe("createQueryBar", () => {
  describe("the rules every machine keeps", () => {
    it("keeps the state where nothing it shows changed", () => {
      const made = createBar("status=failed&name__contains=a");
      made.type("m");
      const before = made.readState();
      const { query, selection } = made.provider.store;
      const publications = made.countPublications(() => {
        query.setSort([{ field: "cores", direction: "asc" }]);
        made.provider.refresh();
        selection.toggle("m1");
        made.type("m");
      });
      expect(publications).toBe(0);
      expect(made.readState()).toBe(before);
    });

    it("keeps each clause another one's change leaves alone", () => {
      const made = createBar("status=failed&name__contains=a");
      const find = (id: string) =>
        made.readState().clauses.find((clause) => clause.id === id);
      const [status, name] = [find(STATUS), find(NAME)];
      made.provider.store.query.setPredicate(anyStatus("ready"));
      expect(find(NAME)).toBe(name);
      expect(find(STATUS)).not.toBe(status);
      made.provider.store.query.removePredicate({
        field: "status",
        operator: "isAny",
        nth: 0,
      });
      expect(made.readState().clauses).toEqual([name]);
      expect(made.readState().clauses.at(0)).toBe(name);
    });

    it("publishes once for one command, whatever it moved", () => {
      const made = createEditedBar();
      // It ends the open clause, removes another and moves the stop.
      expect(made.countPublications(() => made.bar.remove(STATUS))).toBe(1);
      expect(made.countPublications(() => made.bar.clear())).toBe(1);
    });

    it("shows what moved while nobody observed, and says none of it", () => {
      const made = createBar("cores__gte=3", { isObserved: false });
      const { query } = made.provider.store;
      made.readState();
      query.setPredicate({ field: "cores", operator: "lte", operands: [1] });
      expect(made.countPublications(() => made.bar.observe())).toBe(1);
      expect(made.readState().notices).toHaveLength(1);
      expect(made.said).toEqual([]);
      // Said already, or missed: neither is news.
      query.setPredicate(anyStatus("ready"));
      expect(made.said).toEqual([]);
    });

    it("shares one subscription between observers, until the last stops", () => {
      const made = createBar("cores__gte=3", { isObserved: false });
      const { query } = made.provider.store;
      const stopFirst = made.bar.observe();
      const stopSecond = made.bar.observe();
      const conflict: Predicate = {
        field: "cores",
        operator: "lte",
        operands: [1],
      };
      expect(made.countPublications(() => query.setPredicate(conflict))).toBe(
        1,
      );
      expect(made.said).toEqual([
        "The cores filters cannot all hold, so nothing matches.",
      ]);
      stopFirst();
      stopFirst();
      expect(
        made.countPublications(() => query.setPredicate(anyStatus("ready"))),
      ).toBe(1);
      stopSecond();
      expect(
        made.countPublications(() => query.setPredicate(anyStatus("new"))),
      ).toBe(0);
    });

    it("keeps an edit from stop to start, unless its clause left", () => {
      const made = createBar("name__contains=a", { isObserved: false });
      let stop = made.bar.observe();
      openPart(made, `${NAME}:value`);
      made.type("half");
      stop();
      stop = made.bar.observe();
      expect(made.readOpen()?.entry?.value).toBe("half");
      stop();
      made.provider.store.query.clear(["filter"]);
      made.bar.observe();
      expect(made.readOpen()).toBeNull();
      expect(made.readState().tabStop).toBe("entry");
      expect(made.readState().focus).toBeNull();
    });

    it("closes its list, and asks for no focus, once observed again", () => {
      const made = createBar("status=failed", { isObserved: false });
      let stop = made.bar.observe();
      made.bar.arrive("entry");
      stop();
      stop = made.bar.observe();
      expect(made.readState().suggestions.status).toBe("closed");
      made.bar.arrive(`${STATUS}:field`);
      stop();
      made.bar.observe();
      made.provider.store.query.clear(["filter"]);
      expect(made.readState()).toMatchObject({ focus: null, tabStop: "entry" });
    });

    it.each([
      ["removed", null, []],
      ["changed", anyStatus("new"), ["status isAny new"]],
    ] as const)(
      "ends an edit whose clause was %s while nobody observed",
      (_, written, filter) => {
        const made = createBar("status=failed", { isObserved: false });
        const { query } = made.provider.store;
        const stop = made.bar.observe();
        openPart(made, `${STATUS}:value`);
        made.type("ready");
        stop();
        if (written === null) query.clear(["filter"]);
        else query.setPredicate(written);
        made.bar.observe();
        expect(made.readOpen()).toBeNull();
        expect(made.readState()).toMatchObject({
          focus: null,
          tabStop: "entry",
        });
        made.bar.leave();
        expect(made.listFilter()).toEqual(filter);
        expect(made.said).toEqual([]);
      },
    );

    it("drops a clause being built where Back went unobserved", () => {
      const made = createBar("", { isObserved: false });
      const stop = made.bar.observe();
      made.bar.arrive("entry");
      made.bar.choose("status");
      stop();
      made.navigation.navigate(new URLSearchParams("pool=east"), {
        history: "push",
        keepsQuery: false,
      });
      made.bar.observe();
      expect(made.listLabels()).toEqual(["pool is east"]);
    });

    it("follows new words, presets and an announcer, keeping the edit", () => {
      const made = createBar("cores__gte=1");
      openPart(made, "cores__gte__0:value");
      made.type("2");
      const readNames = () =>
        resolveLabels(machines, { fields: { cores: "CPU" } });
      expect(
        made.countPublications(() => made.bar.update({ names: readNames() })),
      ).toBe(1);
      expect(made.readOpen()?.parts.at(0)?.shown).toBe("CPU");
      expect(made.readOpen()?.entry?.value).toBe("2");
      expect(
        made.countPublications(() => made.bar.update({ names: readNames() })),
      ).toBe(0);
      made.type("ma");
      expect(made.readState().suggestions.status).toBe("closed");
      made.bar.update({ presets: PRESETS ?? {} });
      expect(made.listOptions()).toEqual(["Many"]);
      const sheet: string[] = [];
      made.bar.update({
        announcer: { announce: (text) => void sheet.push(text) },
        messages: resolveMessages({ clauseRemoved: () => "gone" }),
      });
      made.bar.remove("cores__gte__0");
      expect(sheet).toEqual(["gone"]);
      expect(made.said).toEqual([]);
    });
  });

  describe("a page without scripts", () => {
    const params = (href: string | null) =>
      [...new URLSearchParams(href?.split("?").at(1)).keys()].sort();
    const createServerBar = (url: string, query?: string) => {
      const { context } = createBar();
      const provider = createDataViewsProvider({
        collection: machines,
        source: createArraySource({
          collection: machines,
          rows: ROWS,
          searchFields: ["name"],
        }),
        navigation: createRequestNavigation({ url }),
        initialState: { query },
      });
      return drive({ ...context, provider });
    };

    it("links every control that changes the query, until it is observed", () => {
      const { bar, readState } = createServerBar(
        "/m?cores__gte=3&cores__lte=1&status=melted&q=al&page=1&size=50",
      );
      const { clauses, notices, clearHref, clearFiltersHref, text } =
        readState();
      expect(text).toBe("al");
      expect(params(clearHref)).toEqual(["page", "size"]);
      expect(params(clearFiltersHref)).toEqual(["page", "q", "size"]);
      expect(
        clauses.map(({ kind, removeHref }) => [kind, ...params(removeHref)]),
      ).toEqual([
        ["filter", "cores__lte", "page", "q", "size", "status"],
        ["filter", "cores__gte", "page", "q", "size", "status"],
        ["search", "cores__gte", "cores__lte", "page", "size", "status"],
        ["refused", "cores__gte", "cores__lte", "page", "q", "size"],
      ]);
      const merge = notices.find(({ mergeLabel }) => mergeLabel !== null);
      expect(merge?.mergeHref).toContain("cores__gte=1");
      bar.observe();
      const after = readState();
      expect([
        after.clearHref,
        after.clearFiltersHref,
        ...after.clauses.map(({ removeHref }) => removeHref),
        ...after.notices.map(({ mergeHref }) => mergeHref),
      ]).toEqual([null, null, null, null, null, null, null, null]);
      expect(after.text).toBe("");
    });

    it("spells the query in full where removing a refused filter leaves none", () => {
      const listRemovals = (url: string, query: string) =>
        createServerBar(url, query)
          .readState()
          .clauses.map(({ kind, removeHref }) => [kind, removeHref]);
      // A bare address would read as the initial state's query.
      expect(listRemovals("/m?tab=a&status=melted", "cores__gte=3")).toEqual([
        ["refused", "/m?tab=a&page=1&size=50"],
      ]);
      // Refused of the initial state: what else that state asks for stays.
      expect(listRemovals("/m", "cores__gte=3&status=melted")).toContainEqual([
        "refused",
        "/m?cores__gte=3&page=1&size=50",
      ]);
    });

    it("links nothing where the query has no address", () => {
      const { readState } = createBar("status=failed&pool=melted", {
        isObserved: false,
      });
      const { clauses, clearHref, clearFiltersHref } = readState();
      expect([clearHref, clearFiltersHref]).toEqual([null, null]);
      expect(clauses.map(({ removeHref }) => removeHref)).toEqual([null, null]);
    });

    it("keeps what was typed before it was observed", () => {
      const made = createBar("q=al", { isObserved: false });
      expect(made.readState().text).toBe("al");
      made.type("be");
      expect(made.readState().text).toBe("be");
      made.bar.observe();
      expect(made.readState().text).toBe("be");
    });
  });

  describe("what the clauses show", () => {
    it("words every kind of clause", () => {
      const made = createBar(
        "status=failed&cores__gte=1&cores__lte=3&owner__isSet=true&pool=melted&q=a",
      );
      expect(made.listLabels()).toEqual([
        "cores at least 1 and at most 3",
        "owner has a value",
        "status is failed",
        "Search for a",
        "pool",
      ]);
      expect(made.readState()).toMatchObject({ applied: 3, clearable: true });
      expect(made.readState().clauses.at(-1)).toMatchObject({
        kind: "refused",
        parts: [{ id: "refused__pool:field", part: "field" }],
      });
      expect(made.readState().notices).toMatchObject([
        { id: "refused__pool", severity: "error", mergeLabel: null },
      ]);
    });

    it("puts the entry in place of the part it takes", () => {
      const made = createBar("name__contains=a&cores__gte=1&cores__lte=3");
      openPart(made, `${NAME}:operator`);
      expect(made.readOpen()).toMatchObject({
        parts: [{ part: "field" }, { part: "value", shown: "a" }],
        entry: { part: "operator", position: 1, label: "Operator for name" },
      });
      openPart(made, `${RANGE}:upper`);
      expect(made.readOpen()).toMatchObject({
        kind: "range",
        parts: [{ part: "field" }, { id: `${RANGE}:lower` }],
        entry: { part: "value", position: 2, value: "3" },
      });
      made.bar.edit(`${RANGE}:lower`);
      expect(made.readOpen()?.entry).toMatchObject({ position: 1, value: "1" });
    });
  });

  describe("how a value is typed", () => {
    it("says the format, and the unit until another one is typed", () => {
      const made = createBar("memory__gte=2048&created__gte=2025-01-02");
      openPart(made, "memory__gte__0:value");
      expect(made.readOpen()?.entry).toMatchObject({
        value: "2\u00a0GiB",
        format: "Number, in MiB or GiB",
        suffix: null,
      });
      made.type("3");
      expect(made.readOpen()?.entry?.suffix).toBe("MiB");
      made.type("3 G");
      made.press("Enter");
      expect(made.readOpen()?.entry?.fault).not.toBeNull();
      openPart(made, "created__gte__0:value");
      expect(made.readOpen()?.entry).toMatchObject({
        template: "YYYY-MM-DD",
        suffix: null,
      });
    });
  });

  describe("building a clause", () => {
    it("takes a field, an operator and values in turn, and says it", () => {
      const made = createBar();
      made.bar.arrive("entry");
      expect(made.listOptions()).toEqual([
        "status",
        "pool",
        "name",
        "cores",
        "owner",
        "memory",
        "created",
      ]);
      made.type("stat");
      made.press("ArrowDown");
      expect(made.readHighlighted()).toBe("status");
      expect(made.press("Enter")).toBe(true);
      expect(made.follow()).toBe("draft:entry");
      expect(made.readOpen()).toMatchObject({ kind: "draft", label: "status" });
      made.press("Enter");
      made.type("failed");
      made.press("Enter");
      expect(made.said).toEqual(["status is failed. Enter again to apply it."]);
      made.press("Enter");
      expect(made.listFilter()).toEqual(["status isAny failed"]);
      expect(made.said.at(-1)).toBe("Added status is failed. 2 items.");
      expect(made.readState()).toMatchObject({
        text: "",
        focus: { kind: "control", id: "entry" },
      });
    });

    it("says what a command did before what now contradicts", () => {
      const made = createBar("status=failed&pool=east");
      made.bar.arrive("entry");
      made.bar.choose("status");
      made.press("Enter");
      made.type("ready");
      made.press("Enter");
      made.said.length = 0;
      made.bar.leave();
      expect(made.said).toEqual([
        "Added status is ready. 0 items.",
        "The status filters cannot all hold, so nothing matches.",
      ]);
    });

    it("starts a clause for a field typed whole, and a search otherwise", () => {
      const made = createBar();
      made.type("Status");
      made.press("Enter");
      expect(made.readOpen()?.label).toBe("status");
      made.press("Escape");
      expect(made.readState().clauses).toEqual([]);
      made.type("alpha");
      made.press("Enter");
      made.type("beta");
      made.press("Enter");
      expect(made.listLabels()).toEqual(["Search for beta"]);
      expect(made.said).toEqual([
        "Added Search for alpha. 1 item.",
        "Changed to Search for beta. 1 item.",
      ]);
      // Text that applies already changes nothing.
      made.type("beta");
      made.press("Enter");
      expect(made.said).toHaveLength(2);
      expect(made.readState().text).toBe("");
      expect(made.press("Enter")).toBe(false);
    });

    it("asks for no focus as a chip goes while focus is on another control", () => {
      const made = createBar("status=failed&pool=east");
      made.bar.arrive(`${POOL}:field`);
      made.bar.leave();
      made.bar.arrive("clear");
      made.provider.store.query.removePredicate({
        field: "pool",
        operator: "isAny",
        nth: 0,
      });
      expect(made.readState()).toMatchObject({ focus: null, tabStop: "entry" });
    });

    it("moves focus on from another control as it goes with the last clause", () => {
      const made = createBar("status=failed");
      made.bar.arrive(`${STATUS}:field`);
      made.bar.arrive("clear");
      made.provider.store.query.clear(["filter"]);
      expect(made.readState().focus).toEqual({ kind: "control", id: "entry" });
    });

    it("goes back to typing the field from the first operator", () => {
      const made = createBar();
      made.bar.arrive("entry");
      made.bar.choose("name");
      made.press("Tab", { shift: true });
      expect(made.readOpen()).toBeNull();
      expect(made.readState().text).toBe("name");
    });

    it("takes the first operator with Tab, and drops a clause left unmade", () => {
      const made = createBar();
      made.bar.arrive("entry");
      made.bar.choose("name");
      made.follow();
      made.press("Tab");
      expect(made.readOpen()?.entry?.part).toBe("value");
      made.press("Tab");
      expect(made.readOpen()).toBeNull();
      expect(made.listFilter()).toEqual([]);
      expect(made.readState().focus).toEqual({ kind: "control", id: "entry" });
    });

    it("edits a part of the clause being built", () => {
      const made = createBar();
      made.bar.arrive("entry");
      made.bar.choose("name");
      // Its field cannot be typed in before it has an operator.
      made.bar.edit("draft:field");
      expect(made.readOpen()?.entry?.part).toBe("operator");
      made.press("Enter");
      made.type("al");
      made.bar.edit("draft:operator");
      expect(made.readOpen()).toMatchObject({
        entry: { part: "operator" },
        parts: [{ part: "field" }, { part: "value", shown: "al" }],
      });
      made.bar.edit("draft:value");
      made.type("");
      made.bar.remove("draft");
      expect(made.readState().clauses).toEqual([]);
    });

    it("throws for typing in a field that does not stand", () => {
      expect(() => createBar().bar.type("text", "a")).toThrow(
        'no text field "text" stands',
      );
    });

    it("leaves the open clause as it was for a field that went", () => {
      const made = createBar("name__contains=alpha&status=failed");
      made.bar.edit(`${NAME}:value`);
      const before = made.readState();
      expect(() => made.bar.type(`${STATUS}:entry`, "beta")).toThrow();
      expect(made.readState()).toBe(before);
    });

    it("keeps a value it cannot read while another part is edited", () => {
      const made = createBar();
      made.bar.arrive("entry");
      made.bar.choose("cores");
      made.press("Enter");
      made.type("many");
      made.bar.edit("draft:operator");
      expect(made.readOpen()?.parts).toHaveLength(1);
    });

    it("says nothing of a clause the query holds already", () => {
      const made = createBar("name__contains=alpha");
      made.bar.arrive("entry");
      made.bar.choose("name");
      made.bar.choose("contains");
      made.type("alpha");
      made.press("Enter");
      expect(made.listFilter()).toEqual(["name contains alpha"]);
      expect(made.readOpen()).toBeNull();
      expect(made.said).toEqual([]);
    });

    it("adds a second clause on the same field and operator", () => {
      const made = createBar("name__contains=alpha");
      made.bar.choose("name");
      made.bar.choose("contains");
      made.type("beta");
      made.press("Enter");
      expect(made.listFilter()).toEqual([
        "name contains alpha",
        "name contains beta",
      ]);
    });

    it("applies a presence as soon as its operator is chosen", () => {
      const made = createBar();
      made.bar.arrive("entry");
      made.bar.choose("owner");
      made.bar.choose("isSet:false");
      expect(made.listFilter()).toEqual(["owner isSet false"]);
    });
  });

  describe("typed operators", () => {
    const openCores = () => {
      const made = createBar();
      made.bar.arrive("entry");
      made.bar.choose("cores");
      made.follow();
      return made;
    };

    it("waits while a longer symbol may follow, then moves to the value", () => {
      const made = openCores();
      made.type(">");
      expect(made.readOpen()?.entry).toMatchObject({
        part: "operator",
        value: ">",
      });
      expect(made.said).toEqual([]);
      made.type(">=2");
      expect(made.readOpen()?.entry).toMatchObject({
        part: "value",
        value: "2",
      });
      expect(made.said).toEqual([]);
      made.press("Enter");
      expect(made.listFilter()).toEqual(["cores gte 2"]);
    });

    it("says a symbol that reads as a wider bound, typed on or entered", () => {
      const typed = openCores();
      typed.type("<3");
      expect(typed.said).toEqual(["Read as at most"]);
      const entered = openCores();
      entered.type(">");
      entered.press("Enter");
      expect(entered.said).toEqual(["Read as at least"]);
      expect(entered.readOpen()?.entry).toMatchObject({
        part: "value",
        value: "",
      });
      const tabbed = openCores();
      tabbed.type("<");
      tabbed.press("Tab");
      expect(tabbed.said).toEqual(["Read as at most"]);
      expect(tabbed.readOpen()?.entry?.part).toBe("value");
    });
  });

  describe("editing a clause", () => {
    it("applies the highlighted option when focus leaves the clause", () => {
      for (const leave of ["elsewhere", "outside", "pressed"] as const) {
        const made = createEditedBar();
        made.press("ArrowDown");
        if (leave === "elsewhere") made.bar.arrive(`${STATUS}:field`);
        if (leave === "outside") made.bar.leave();
        // A press on another chip drops it with the list.
        if (leave === "pressed") made.bar.edit(`${STATUS}:operator`);
        expect(made.listFilter()).toContain(
          leave === "pressed" ? "pool isAny east" : "pool isNone east",
        );
      }
    });

    it("keeps the values a choice held when none is picked", () => {
      for (const leave of ["Enter", "Tab", "Escape", null] as const) {
        const made = createBar("status=failed");
        openPart(made, `${STATUS}:value`);
        expect(made.readOpen()?.parts).toHaveLength(2);
        if (leave === null) made.bar.leave();
        else made.press(leave);
        // The first Escape closes the list.
        if (leave === "Escape") made.press(leave);
        expect(made.listFilter()).toEqual(["status isAny failed"]);
        expect(made.readOpen()).toBeNull();
        expect(made.said).toEqual([]);
      }
    });

    it("replaces the values, and moves focus to the part it kept", () => {
      const made = createBar("status=failed");
      openPart(made, `${STATUS}:value`);
      made.bar.choose("ready");
      made.bar.choose("new");
      // Held already: choosing it again writes nothing.
      made.bar.choose("new");
      expect(made.readState().suggestions).toMatchObject({
        status: "open",
        footer: "Enter adds a value; Enter again applies them",
      });
      made.press("Enter");
      expect(made.listFilter()).toEqual(["status isAny new ready"]);
      expect(made.said.at(-1)).toBe(
        "Changed to status is any of new, ready. 3 items.",
      );
      expect(made.readState().focus).toEqual({
        kind: "control",
        id: `${STATUS}:value`,
      });
    });

    it("applies the last value with Space", () => {
      const made = createBar("status=failed");
      openPart(made, `${STATUS}:value`);
      expect(made.press(" ")).toBe(false);
      made.press("ArrowDown");
      made.press("ArrowDown");
      expect(made.press(" ")).toBe(true);
      expect(made.listFilter()).toEqual(["status isAny ready"]);
      openPart(made, `${STATUS}:operator`);
      expect(made.press(" ")).toBe(false);
    });

    it("moves a clause to another operator, its chip following", () => {
      const made = createEditedBar();
      made.press("ArrowDown");
      expect(made.readHighlighted()).toBe("isNone");
      made.press("Enter");
      expect(made.listFilter()).toEqual([
        "pool isNone east",
        "status isAny failed",
      ]);
      expect(made.readState().focus).toEqual({
        kind: "control",
        id: "pool__isNone__0:operator",
      });
    });

    it("asks for an operator and a value where another field needs them", () => {
      const made = createBar("name__contains=a");
      openPart(made, `${NAME}:field`);
      made.bar.choose("cores");
      expect(made.readOpen()).toMatchObject({
        id: NAME,
        label: "cores",
        entry: { part: "operator" },
      });
      // Without an operator its field cannot be typed in again.
      made.bar.edit(`${NAME}:field`);
      expect(made.readOpen()?.entry?.part).toBe("operator");
      made.bar.choose("gte");
      made.type("2");
      made.press("Enter");
      expect(made.listFilter()).toEqual(["cores gte 2"]);
    });

    it("drops an edit left without a value on another field", () => {
      const made = createBar("name__contains=a");
      openPart(made, `${NAME}:field`);
      made.bar.choose("cores");
      // With nothing typed or highlighted, Enter has nothing to take.
      made.press("Enter");
      expect(made.readOpen()?.entry?.part).toBe("operator");
      made.press("Tab");
      made.press("Enter");
      expect(made.readOpen()?.entry?.part).toBe("value");
      made.press("Tab");
      expect(made.listFilter()).toEqual(["name contains a"]);
      expect(made.readState().focus).toEqual({
        kind: "beyond",
        direction: "forward",
      });
    });

    it("takes what is typed into the part pressed beside it", () => {
      const made = createBar("name__contains=a&cores__gte=1");
      openPart(made, `${NAME}:value`);
      made.type("lph");
      made.bar.edit(`${NAME}:operator`);
      expect(made.readOpen()?.parts.at(-1)?.shown).toBe("lph");
      openPart(made, "cores__gte__0:value");
      made.type("many");
      made.bar.edit("cores__gte__0:operator");
      expect(made.readOpen()?.parts.at(-1)?.shown).toBe("1");
    });

    it("hands the search back to the entry it was typed in", () => {
      const made = createBar("q=al&status=failed");
      made.bar.edit("search:search");
      expect(made.readState()).toMatchObject({
        text: "al",
        focus: { kind: "control", id: "entry" },
      });
      // The press may be reported before focus moved: it is still on its way.
      made.bar.arrive("search:search");
      expect(made.follow()).toBe("entry");
      expect(made.readState()).toMatchObject({ tabStop: "entry", focus: null });
    });

    it("edits nothing of a refused clause", () => {
      const made = createBar("pool=melted");
      made.bar.edit("refused__pool:field");
      expect(made.readOpen()).toBeNull();
      expect(() => made.bar.edit("nowhere")).toThrow('no part "nowhere"');
      expect(() => made.bar.choose("nowhere")).toThrow('no option "nowhere"');
      expect(() => made.bar.remove("nowhere")).toThrow('no clause "nowhere"');
    });

    it("ends with Back, and with its clause going elsewhere", () => {
      const made = createBar("name__contains=a");
      made.provider.store.query.setPredicate(anyStatus("ready"));
      openPart(made, `${NAME}:value`);
      made.type("half");
      made.navigation.back();
      expect(made.readOpen()).toBeNull();
      expect(made.listFilter()).toEqual(["name contains a"]);
      openPart(made, `${NAME}:value`);
      // Another part of the page moves it: the edit goes with what it held.
      made.provider.store.query.setPredicate({
        field: "name",
        operator: "contains",
        operands: ["b"],
      });
      expect(made.readOpen()).toBeNull();
      openPart(made, `${NAME}:value`);
      made.provider.store.query.setPredicate(anyStatus("new"));
      expect(made.readOpen()).not.toBeNull();
    });
  });

  describe("what cannot apply", () => {
    it("keeps a refusal when the entry is given the text it holds", () => {
      const made = createEditedBar();
      made.type("nothing");
      made.press("Tab");
      const before = made.readState();
      expect(made.readOpen()?.entry?.fault).not.toBeNull();
      made.type("nothing");
      expect(made.readState()).toBe(before);
      expect(made.said).toHaveLength(1);
    });

    it("says that a filter still applies only where one did", () => {
      const made = createBar("cores__gte=1");
      openPart(made, "cores__gte__0:value");
      made.type("many");
      made.press("Enter");
      expect(made.said.at(-1)).toContain("previous restriction");
      const built = createBar();
      built.bar.choose("cores");
      built.bar.choose("gte");
      built.type("many");
      built.press("Enter");
      expect(built.said).toHaveLength(1);
      expect(built.said.at(-1)).not.toContain("previous restriction");
    });

    it("keeps a value it cannot read open, and says why", () => {
      const made = createBar("cores__gte=1");
      openPart(made, "cores__gte__0:value");
      for (const key of ["Enter", "Tab"]) {
        made.type("many");
        made.press(key);
        expect(made.readOpen()?.entry?.fault).not.toBeNull();
        expect(made.readState().notices).toMatchObject([
          { id: "invalid", severity: "error" },
        ]);
        expect(made.said.at(-1)).toBe(made.readState().notices.at(0)?.text);
        made.type("");
        expect(made.readState().notices).toEqual([]);
      }
      made.type("many");
      made.press("Tab", { shift: true });
      expect(made.readOpen()?.entry).toMatchObject({
        part: "operator",
        fault: null,
      });
    });

    it("says the refusal of a clause left behind, and drops it", () => {
      const made = createBar("", { presets: REFUSED ?? {} });
      made.bar.arrive("entry");
      made.bar.choose("cores");
      made.press("Enter");
      made.bar.leave();
      made.bar.arrive("entry");
      made.bar.choose("cores");
      made.press("Enter");
      made.follow();
      made.type("odd");
      made.press("Enter");
      expect(made.readOpen()?.entry?.fault).not.toBeNull();
      expect(made.said).toHaveLength(1);
      made.type("Odd");
      made.bar.leave();
      expect(made.said).toHaveLength(2);
      expect(made.said.at(-1)).toMatch(/cannot be filtered/);
      expect(made.readOpen()).toBeNull();
      expect(made.listFilter()).toEqual([]);
    });

    it("drops a value nobody can read when focus leaves it", () => {
      const made = createBar("created__gte=2025-01-02");
      openPart(made, "created__gte__0:value");
      made.type("2025-01");
      made.press("Enter");
      expect(made.readOpen()?.entry?.fault).not.toBeNull();
      made.bar.leave();
      expect(made.readOpen()).toBeNull();
      expect(made.listFilter()).toEqual(["created gte 2025-01-02"]);
    });

    it("says every refusal of the source, and leaves the query alone", () => {
      const made = createRefusingBar(
        "cores__gte=1&cores__lte=3&name__contains=a&status=failed&q=a",
      );
      made.provider.store.query.addPredicate(anyStatus("ready"));
      const before = made.listFilter();
      made.refuse();
      const commands: readonly (() => void)[] = [
        () => made.bar.remove(NAME),
        () => made.bar.merge("status__disjoint-options"),
        () => made.bar.clear(),
        () => {
          made.type("beta");
          made.bar.press("entry", pressOf("Enter"));
        },
        () => {
          openPart(made, `${RANGE}:lower`);
          made.type("2");
          made.press("Tab");
        },
      ];
      for (const [at, run] of commands.entries()) {
        run();
        expect(made.said).toHaveLength(at + 1);
        expect(made.said.at(-1)).toMatch(/too busy/i);
      }
      const refused = made.readOpen()?.entry;
      expect(refused).toMatchObject({ position: 1, value: "2" });
      expect(refused?.fault).toContain("too busy");
      expect(made.listFilter()).toEqual(before);
    });

    it("warns of clauses nothing can merge", () => {
      const made = createBar();
      for (const name of ["alpha", "beta"]) {
        made.provider.store.query.addPredicate({
          field: "name",
          operator: "is",
          operands: [name],
        });
      }
      expect(made.readState().notices).toMatchObject([
        { severity: "warning", mergeLabel: null, mergeHref: null },
      ]);
      const { length } = made.said;
      made.bar.merge("name__different-text");
      expect(made.said).toHaveLength(length);
    });

    it("stays on a listed part whose text matches nothing", () => {
      const made = createEditedBar();
      made.type("nothing");
      expect(made.readState().suggestions).toMatchObject({
        status: "empty",
        text: "No matches",
      });
      made.press("Enter");
      expect(made.said).toEqual([]);
      made.press("Tab");
      expect(made.readOpen()?.entry).toMatchObject({ part: "operator" });
      expect(made.readOpen()?.entry?.fault).not.toBeNull();
      made.bar.leave();
      expect(made.listFilter()).toContain("pool isAny east");
    });
  });

  describe("Tab through a clause", () => {
    it("walks its parts and out of the bar, applying what was typed", () => {
      const made = createBar("name__contains=a");
      openPart(made, `${NAME}:field`);
      made.press("Tab");
      expect(made.readOpen()?.entry?.part).toBe("operator");
      made.type("starts");
      made.press("Tab");
      expect(made.readOpen()?.entry?.part).toBe("value");
      made.type("al");
      made.press("Tab");
      expect(made.listFilter()).toEqual(["name startsWith al"]);
      expect(made.readState().focus).toEqual({
        kind: "beyond",
        direction: "forward",
      });
      openPart(made, "name__startsWith__0:operator");
      made.press("Tab", { shift: true });
      made.press("Tab", { shift: true });
      expect(made.readState().focus).toEqual({
        kind: "beyond",
        direction: "backward",
      });
    });

    it("takes the highlighted option, and the operator held already", () => {
      const made = createEditedBar();
      made.press("ArrowDown");
      made.press("Tab");
      expect(made.readOpen()?.parts.at(1)?.shown).toBe("≠");
      const held = createEditedBar();
      held.type("is");
      held.press("Tab");
      expect(held.readOpen()?.entry?.part).toBe("value");
      held.press("Tab");
      expect(held.listFilter()).toContain("pool isAny east");
    });

    it("takes the option typed text narrows to, or spells whole", () => {
      const made = createBar("status=failed&pool=east");
      openPart(made, `${STATUS}:value`);
      made.type("rea");
      made.press("Tab");
      expect(made.listFilter()).toContain("status isAny ready");
      openPart(made, `${POOL}:operator`);
      made.type("is none of");
      made.bar.leave();
      expect(made.listFilter()).toContain("pool isNone east");
    });

    it("takes a value typed text narrows to before a preset", () => {
      const made = createBar("status=ready", {
        presets: {
          status: [
            {
              label: "Failing",
              resolve: () => ({
                operator: "isAny",
                operands: ["failed", "new"],
              }),
            },
          ],
        },
      });
      openPart(made, `${STATUS}:value`);
      made.type("fail");
      expect(made.listOptions()).toEqual(["Failing", "failed"]);
      made.press("Enter");
      // The first Enter chooses, the second applies.
      made.press("Enter");
      expect(made.listFilter()).toEqual(["status isAny failed"]);
    });

    it("goes on with Enter from an option held already", () => {
      const made = createEditedBar();
      made.type("is");
      made.press("Enter");
      expect(made.readOpen()?.entry?.part).toBe("value");
      made.type("east");
      made.press("Enter");
      made.type("east");
      made.press("Enter");
      expect(made.listFilter()).toContain("pool isAny east");
      expect(made.readOpen()).toBeNull();
    });

    it("walks a range's bounds, writing each, and leaves past either end", () => {
      const made = createBar("cores__gte=1&cores__lte=3");
      openPart(made, `${RANGE}:lower`);
      made.type("2");
      made.press("Tab");
      expect(made.readOpen()?.entry).toMatchObject({ position: 2, value: "3" });
      expect(made.listFilter()).toEqual(["cores gte 2", "cores lte 3"]);
      expect(made.said).toEqual(["Changed to cores at least 2. 2 items."]);
      made.press("Tab", { shift: true });
      expect(made.readOpen()?.entry).toMatchObject({ position: 1, value: "2" });
      made.type("x");
      made.press("Tab");
      expect(made.readOpen()?.entry?.fault).not.toBeNull();
      made.type("2");
      made.press("Tab", { shift: true });
      expect(made.readState().focus).toEqual({
        kind: "beyond",
        direction: "backward",
      });
      openPart(made, `${RANGE}:upper`);
      made.press("Tab");
      expect(made.readState().focus).toEqual({
        kind: "beyond",
        direction: "forward",
      });
    });

    it("says nothing of a bound it leaves as it was", () => {
      const made = createBar("cores__gte=1&cores__lte=3");
      openPart(made, `${RANGE}:lower`);
      made.press("Tab");
      expect(made.readOpen()?.entry).toMatchObject({ position: 2 });
      expect(made.said).toEqual([]);
    });

    it("returns focus to the bound it applied", () => {
      const made = createBar("cores__gte=1&cores__lte=3");
      openPart(made, `${RANGE}:upper`);
      made.type("4");
      made.press("Enter");
      expect(made.listFilter()).toEqual(["cores gte 1", "cores lte 4"]);
      expect(made.follow()).toBe(`${RANGE}:upper`);
    });

    it("keeps the lower bound open, with focus, when the range's field is pressed", () => {
      const made = createBar("cores__gte=1&cores__lte=3");
      openPart(made, `${RANGE}:field`);
      const lower = made.readOpen()?.entry?.label;
      made.bar.edit(`${RANGE}:field`);
      expect(made.follow()).toBe(`${RANGE}:entry`);
      expect(made.readOpen()?.entry?.label).toBe(lower);
      made.bar.edit(`${RANGE}:upper`);
      expect(made.readState().focus).toEqual({
        kind: "control",
        id: `${RANGE}:entry`,
      });
      expect(made.readOpen()?.entry?.label).not.toBe(lower);
    });
  });

  describe("removing, merging and clearing", () => {
    it("closes the list with Clear, so Enter after it picks nothing", () => {
      const made = createBar("status=failed");
      made.bar.arrive("entry");
      made.press("ArrowDown");
      expect(made.readHighlighted()).not.toBeNull();
      made.bar.clear();
      made.follow();
      expect(made.readHighlighted()).toBeNull();
      made.press("Enter");
      expect(made.readState().clauses).toEqual([]);
    });

    it("moves the stop to the chip that takes the removed one's place", () => {
      const made = createBar("status=failed&pool=east&name__contains=a");
      expect(made.readState().clauses.map(({ id }) => id)).toEqual([
        NAME,
        POOL,
        STATUS,
      ]);
      made.bar.remove(NAME);
      expect(made.readState().focus).toEqual({
        kind: "control",
        id: `${POOL}:field`,
      });
      expect(made.said).toEqual(["Removed name contains a. 1 item."]);
      made.bar.remove(STATUS);
      expect(made.readState()).toMatchObject({
        focus: { id: `${POOL}:field` },
        tabStop: `${POOL}:field`,
      });
      made.bar.remove(POOL);
      expect(made.readState()).toMatchObject({
        focus: { id: "entry" },
        clearable: false,
      });
    });

    it("removes the search, a refused clause and a range", () => {
      const made = createBar("q=a&cores__gte=1&cores__lte=3&pool=melted");
      made.bar.remove("search");
      expect(made.readState().focus).toEqual({
        kind: "control",
        id: "refused__pool:remove",
      });
      made.bar.remove(RANGE);
      made.bar.remove("refused__pool");
      expect(made.readState().clauses).toEqual([]);
      expect(made.said.map((text) => text.split(".").at(0))).toEqual([
        "Removed Search for a",
        "Removed cores at least 1 and at most 3",
        "Removed pool",
      ]);
    });

    it("removes a range, whatever is typed in one of its bounds", () => {
      const made = createBar("cores__gte=1&cores__lte=3");
      openPart(made, `${RANGE}:lower`);
      made.type("2");
      made.bar.remove(RANGE);
      expect(made.listFilter()).toEqual([]);
    });

    it("ends the clause open elsewhere before it removes one", () => {
      const made = createBar("cores__gte=1&cores__lte=3&name__contains=a");
      openPart(made, `${RANGE}:lower`);
      made.type("2");
      made.bar.remove(NAME);
      expect(made.listFilter()).toEqual(["cores gte 2", "cores lte 3"]);
      made.provider.store.query.setPredicate(anyStatus("ready"));
      openPart(made, `${STATUS}:operator`);
      made.bar.remove(RANGE);
      expect(made.listFilter()).toEqual(["status isAny ready"]);
    });

    it("ends the open clause for the search, and for a refused one", () => {
      const made = createBar("name__contains=a&q=a&pool=melted");
      openPart(made, `${NAME}:value`);
      made.type("b");
      made.bar.remove("search");
      expect(made.listLabels()).toEqual(["name contains b", "pool"]);
      made.bar.focused();
      made.bar.arrive("entry");
      made.bar.choose("pool");
      made.follow();
      made.bar.choose("isAny");
      made.follow();
      made.bar.choose("west");
      made.said.length = 0;
      // Applying it replaces the refused clause, so nothing is left to remove.
      made.bar.remove("refused__pool");
      expect(made.listLabels()).toEqual(["name contains b", "pool is west"]);
      expect(made.said).toEqual(["Added pool is west. 1 item."]);
    });

    it("merges clauses that conflict into what was meant", () => {
      const made = createBar("status=failed");
      made.provider.store.query.addPredicate(anyStatus("ready"));
      made.said.length = 0;
      const [notice] = made.readState().notices;
      expect(notice).toMatchObject({
        severity: "warning",
        mergeLabel: "Merge the status filters",
      });
      made.bar.merge("status__disjoint-options");
      expect(made.listFilter()).toEqual(["status isAny failed ready"]);
      expect(made.readState().notices).toEqual([]);
      expect(made.readState().focus).toEqual({
        kind: "control",
        id: `${STATUS}:field`,
      });
      expect(made.said).toHaveLength(1);
      // The notice went meanwhile.
      made.bar.merge("status__disjoint-options");
      expect(made.said).toHaveLength(1);
    });

    it("ends the open clause before it merges, which may resolve it", () => {
      const made = createBar("cores__gte=3&cores__lte=1&name__contains=a");
      openPart(made, "cores__gte__0:value");
      made.type("0");
      made.bar.merge("cores__crossed-bounds");
      expect(made.listFilter()).toContain("cores gte 0");
      expect(made.readState().notices).toEqual([]);
    });

    it("clears every filter and the search, and says so once", () => {
      const made = createBar("status=failed&q=a&pool=melted");
      made.type("half");
      made.bar.clear();
      expect(made.readState()).toMatchObject({
        clauses: [],
        text: "",
        clearable: false,
        focus: { kind: "control", id: "entry" },
      });
      expect(made.said).toEqual([
        "Cleared the filters and the search. 5 items.",
      ]);
    });
  });

  describe("keys on the chips", () => {
    it("removes with Delete and Backspace, from the last chip on", () => {
      const made = createBar("status=failed&pool=east");
      expect(made.press("Backspace")).toBe(true);
      expect(made.follow()).toBe(`${STATUS}:field`);
      made.bar.press(`${STATUS}:field`, pressOf("Backspace"));
      expect(made.follow()).toBe(`${POOL}:field`);
      made.bar.press(`${POOL}:remove`, pressOf("Delete"));
      expect(made.readState().clauses).toEqual([]);
      expect(made.press("Backspace")).toBe(false);
    });

    it("returns to the entry with Escape, or by typing a character", () => {
      const made = createBar("status=failed");
      made.bar.arrive(`${STATUS}:field`);
      made.bar.press(`${STATUS}:field`, pressOf("Escape"));
      expect(made.follow()).toBe("entry");
      made.bar.arrive(`${STATUS}:field`);
      made.bar.press(`${STATUS}:field`, pressOf("n"));
      expect(made.follow()).toBe("entry");
      expect(made.readState().text).toBe("n");
    });

    it("leaves commands, a composition and Space to the page", () => {
      const made = createBar("status=failed");
      const before = made.readState();
      const press = (press: KeyPress) =>
        made.bar.press(`${STATUS}:field`, press);
      expect(press(pressOf("c", { modified: true }))).toBe(false);
      expect(press(pressOf("n", { composing: true }))).toBe(false);
      expect(press(pressOf(" "))).toBe(false);
      expect(made.bar.press("nowhere", pressOf("Delete"))).toBe(false);
      expect(made.readState()).toBe(before);
    });

    it("ends the edit for Escape on another chip, and for typing", () => {
      const made = createEditedBar();
      made.bar.press(`${STATUS}:remove`, pressOf("Escape"));
      expect(made.readOpen()).toBeNull();
      expect(made.readState().suggestions).toEqual({ status: "closed" });
      made.follow();
      openPart(made, `${POOL}:operator`);
      made.bar.type("entry", "m");
      expect(made.readOpen()).toBeNull();
      expect(made.readState()).toMatchObject({
        text: "m",
        tabStop: "entry",
        focus: null,
      });
      made.bar.arrive("nowhere");
      expect(made.readState()).toMatchObject({
        tabStop: "entry",
        suggestions: { status: "closed" },
      });
    });

    it("falls back to the entry where a chip went unobserved", () => {
      const made = createBar("status=failed&pool=east", { isObserved: false });
      made.bar.edit(`${STATUS}:operator`);
      made.bar.press(`${STATUS}:entry`, pressOf("Escape"));
      expect(made.readState().focus).toMatchObject({
        id: `${STATUS}:operator`,
      });
      made.provider.store.query.clear(["filter"]);
      made.bar.highlight(null);
      expect(made.readState()).toMatchObject({
        focus: { kind: "control", id: "entry" },
        tabStop: "entry",
      });
      expect(made.bar.press("entry", pressOf("ArrowLeft"))).toBe(false);
    });

    it("moves between the chips and the entry with the arrows", () => {
      const made = createBar("status=failed&pool=melted");
      made.bar.arrive("entry");
      made.type("m");
      expect(made.press("ArrowLeft", { caret: "end" })).toBe(false);
      expect(made.press("ArrowLeft", { caret: "start" })).toBe(true);
      expect(made.follow()).toBe("refused__pool:remove");
      made.bar.press("refused__pool:remove", pressOf("ArrowLeft"));
      expect(made.follow()).toBe(`${STATUS}:field`);
      expect(made.bar.press(`${STATUS}:field`, pressOf("ArrowLeft"))).toBe(
        false,
      );
      made.bar.press(`${STATUS}:field`, pressOf("ArrowRight"));
      made.follow();
      made.bar.press("refused__pool:remove", pressOf("ArrowRight"));
      expect(made.follow()).toBe("entry");
    });

    it("gives the stop to the entry when another part removes its chip", () => {
      const made = createBar("status=failed&pool=east");
      made.bar.arrive(`${POOL}:field`);
      made.provider.store.query.removePredicate({
        field: "pool",
        operator: "isAny",
        nth: 0,
      });
      expect(made.readState()).toMatchObject({
        tabStop: "entry",
        focus: { kind: "control", id: "entry" },
      });
    });
  });

  describe("the open list", () => {
    it("moves round by one, and by ten as far as either end", () => {
      const made = createBar();
      made.bar.arrive("entry");
      made.press("ArrowUp");
      expect(made.readHighlighted()).toBe("created");
      made.press("ArrowDown");
      expect(made.readHighlighted()).toBe("status");
      made.press("PageUp");
      expect(made.readHighlighted()).toBe("status");
      made.press("PageDown");
      expect(made.readHighlighted()).toBe("created");
      made.press("PageDown");
      expect(made.readHighlighted()).toBe("created");
      made.bar.highlight("pool");
      expect(made.readHighlighted()).toBe("pool");
      made.bar.highlight(null);
      expect(made.readHighlighted()).toBeNull();
    });

    it("changes nothing for an option the clause holds", () => {
      const made = createEditedBar();
      expect(made.countPublications(() => made.bar.choose("isAny"))).toBe(0);
      expect(made.readOpen()?.entry?.part).toBe("operator");
    });

    it("closes with Escape, then Escape ends the edit; Down opens it", () => {
      const made = createEditedBar();
      made.press("Escape");
      expect(made.readState().suggestions).toEqual({ status: "closed" });
      made.press("ArrowDown", { modified: true });
      expect(made.readHighlighted()).toBeNull();
      made.press("Escape");
      made.press("ArrowDown");
      expect(made.readHighlighted()).toBe("isNone");
      made.press("Escape");
      expect(made.readOpen()).not.toBeNull();
      made.press("Escape");
      expect(made.readOpen()).toBeNull();
      expect(made.readState().focus).toEqual({
        kind: "control",
        id: `${POOL}:operator`,
      });
    });

    it("chooses with Alt and Up, which is taken with nothing highlighted", () => {
      const made = createBar();
      made.bar.arrive("entry");
      expect(made.press("ArrowUp", { modified: true })).toBe(true);
      made.press("ArrowDown");
      made.press("ArrowUp", { modified: true });
      expect(made.readOpen()?.label).toBe("status");
    });

    it("opens under nothing without options, or for a value that is typed", () => {
      const made = createBar("name__contains=a");
      openPart(made, `${NAME}:value`);
      expect(made.press("ArrowDown")).toBe(false);
      expect(made.readState().suggestions).toEqual({ status: "closed" });
      made.press("Escape");
      made.follow();
      expect(made.bar.press(`${NAME}:value`, pressOf("ArrowDown"))).toBe(false);
    });

    it("offers a field's presets, which resolve as they are chosen", () => {
      const made = createBar("cores__gte=1", { presets: PRESETS ?? {} });
      openPart(made, "cores__gte__0:value");
      expect(made.listOptions()).toEqual(["Many"]);
      made.type("m");
      made.press("Enter");
      expect(made.listFilter()).toEqual(["cores gte 3"]);
      openPart(made, "cores__gte__0:value");
      made.type("many");
      made.press("Enter");
      expect(made.readOpen()).toBeNull();
    });
  });

  describe("a list closed with Escape", () => {
    it("opens again as text is typed", () => {
      const made = createBar("status=failed");
      openPart(made, `${STATUS}:value`);
      made.press("Escape");
      expect(made.readState().suggestions.status).toBe("closed");
      made.type("rea");
      expect(made.listOptions()).toEqual(["ready"]);
    });

    it("opens again in the next entry that takes focus", () => {
      const made = createBar("status=failed");
      made.bar.arrive("entry");
      made.press("Escape");
      expect(made.readState().suggestions.status).toBe("closed");
      made.bar.arrive(`${STATUS}:field`);
      made.bar.arrive("entry");
      expect(made.readState().suggestions.status).toBe("open");
    });
  });

  describe("options the server lists", () => {
    const zones = createCollection({
      identify: readId,
      fields: [
        { field: "zone", kind: "choices" },
        { field: "tier", kind: "choices", options: ["one", "two"] },
      ],
    });
    const createZoneBar = () => {
      const source = createManualSource({
        capabilities: declareCapabilities(zones, {
          filter: { zone: ["isAny"], tier: ["isAny"] },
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
      const driven = drive({
        provider,
        messages: resolveMessages({}),
        names: resolveLabels(zones, {}),
        announcer: { announce: (text) => void said.push(text) },
      });
      const stop = driven.bar.observe();
      driven.bar.arrive("entry");
      driven.bar.choose("zone");
      driven.follow();
      driven.press("Enter");
      driven.follow();
      const answer = (rows: number) =>
        source.readLatest().deliver({
          status: "succeeded",
          page: {
            ...buildPage([]),
            counts: {
              pageable: countExactly(rows),
              matched: countExactly(rows),
            },
            facets: {
              zone: {
                kind: "values",
                values: [
                  { value: "north", count: countExactly(4) },
                  { value: "south", count: { kind: "unknown" } },
                ],
              },
            },
          },
        });
      return { ...driven, answer, refresh: provider.refresh, said, stop };
    };

    it("says they are loading, then lists them with their counts", () => {
      const made = createZoneBar();
      expect(made.readState().suggestions).toMatchObject({
        status: "loading",
        options: [],
      });
      made.answer(4);
      expect(made.readState().suggestions).toMatchObject({
        status: "open",
        options: [
          { label: "north", hint: "4 items" },
          { label: "south", hint: null },
        ],
      });
    });

    it("lists the schema's own options before any answer", () => {
      const made = createZoneBar();
      made.press("Escape");
      made.press("Escape");
      made.follow();
      made.bar.choose("tier");
      made.follow();
      made.press("Enter");
      made.follow();
      expect(made.readState().suggestions).toMatchObject({
        status: "open",
        options: [{ label: "one" }, { label: "two" }],
      });
    });

    it("says what a command did once its result is counted", () => {
      const made = createZoneBar();
      made.answer(4);
      made.bar.choose("north");
      made.press("Enter");
      expect(made.said).toHaveLength(1);
      made.answer(3);
      expect(made.said.at(-1)).toBe("Added zone is north. 3 items.");
    });

    it("keeps the options at the next query, their counts gone", () => {
      const made = createZoneBar();
      made.answer(4);
      made.bar.choose("north");
      made.press("Enter");
      made.follow();
      made.bar.edit("zone__isAny__0:value");
      made.follow();
      expect(made.readState().suggestions).toMatchObject({
        status: "open",
        options: [
          { label: "north", hint: null },
          { label: "south", hint: null },
        ],
      });
    });

    it("never says words that still waited when the last observer left", () => {
      const made = createZoneBar();
      made.answer(4);
      made.bar.choose("north");
      made.press("Enter");
      made.stop();
      made.bar.observe();
      made.answer(3);
      expect(made.said).toHaveLength(1);
    });

    it("never says what a command did while nobody observed", () => {
      const made = createZoneBar();
      made.answer(4);
      made.bar.choose("north");
      made.stop();
      made.press("Enter");
      made.answer(3);
      made.said.length = 0;
      made.bar.observe();
      made.refresh();
      made.answer(5);
      expect(made.said).toEqual([]);
    });
  });

  describe("the narrow bar", () => {
    it("shows the applied search in its entry, and gives it back", () => {
      const made = createBar("q=al&status=failed");
      made.bar.arrive(`${STATUS}:field`);
      made.bar.setSearchOnly(true);
      expect(made.readState()).toMatchObject({
        searchOnly: true,
        text: "al",
        tabStop: "entry",
        focus: null,
        suggestions: { status: "closed" },
      });
      expect(made.countPublications(() => made.bar.setSearchOnly(true))).toBe(
        0,
      );
      made.provider.store.query.setSearch("be");
      expect(made.readState().text).toBe("be");
      made.bar.setSearchOnly(false);
      expect(made.readState().text).toBe("");
    });

    it("searches with any text, and removes the search when emptied", () => {
      const made = createBar();
      made.bar.setSearchOnly(true);
      expect(made.press("Enter")).toBe(false);
      made.type("status");
      made.press("Enter");
      expect(made.readState()).toMatchObject({ text: "status" });
      expect(made.press("Backspace")).toBe(false);
      expect(made.press("ArrowLeft", { caret: "start" })).toBe(false);
      expect(made.press("ArrowDown")).toBe(false);
      made.type("");
      made.press("Enter");
      expect(made.readState().clauses).toEqual([]);
      expect(made.said.at(-1)).toBe("Removed Search for status. 5 items.");
    });

    it("keeps its entry in the tab order when the sheet removes a chip", () => {
      const made = createBar("status=failed&pool=east");
      made.bar.setSearchOnly(true);
      made.bar.remove(STATUS);
      expect(made.readState().tabStop).toBe("entry");
    });

    it("moves focus to its entry after a merge: the merged chip is in the sheet", () => {
      const made = createBar("status=failed&status__isAny__1=ready");
      made.bar.setSearchOnly(true);
      made.bar.merge("status__disjoint-options");
      expect(made.readState().focus).toEqual({ kind: "control", id: "entry" });
    });

    it("keeps what was typed and not applied, narrow or wide", () => {
      const made = createBar("q=al");
      made.type("half");
      made.bar.setSearchOnly(true);
      expect(made.readState().text).toBe("half");
      made.provider.store.query.setSearch("be");
      made.bar.setSearchOnly(false);
      expect(made.readState().text).toBe("half");
    });
  });

  describe("focus", () => {
    it("moves nowhere for a change made elsewhere, once focus left", () => {
      const made = createBar("status=failed&pool=east");
      const removePool = () =>
        made.provider.store.query.removePredicate({
          field: "pool",
          operator: "isAny",
          nth: 0,
        });
      made.bar.arrive(`${POOL}:field`);
      made.bar.leave();
      removePool();
      expect(made.readState()).toMatchObject({ focus: null, tabStop: "entry" });
      // Back again, a control that goes is made up for.
      made.bar.arrive(`${STATUS}:field`);
      made.provider.store.query.clear(["filter"]);
      expect(made.readState().focus).toEqual({ kind: "control", id: "entry" });
    });

    it("moves nowhere for a change made elsewhere, once Tab went past the bar", () => {
      const made = createBar("status=failed");
      openPart(made, `${STATUS}:field`);
      made.press("Tab", { shift: true });
      expect(made.readState().focus).toMatchObject({ kind: "beyond" });
      made.bar.focused();
      made.provider.store.query.clear(["filter"]);
      expect(made.readState().focus).toBeNull();
    });

    it("still goes where a command of the bar asks, after it left", () => {
      const made = createBar("status=failed&pool=east");
      made.bar.arrive("entry");
      made.bar.leave();
      made.bar.edit(`${POOL}:operator`);
      expect(made.follow()).toBe(`${POOL}:entry`);
    });

    it("asks for none as focus leaves a clause being edited", () => {
      const made = createBar("status=failed");
      openPart(made, `${STATUS}:value`);
      made.bar.leave();
      expect(made.readOpen()).toBeNull();
      expect(made.readState().focus).toBeNull();
    });

    it("closes the list as focus leaves, and keeps a request that waits", () => {
      const made = createBar("status=failed");
      made.bar.arrive("entry");
      expect(made.readState().suggestions.status).toBe("open");
      made.bar.leave();
      expect(made.readState().suggestions.status).toBe("closed");
      made.bar.remove(STATUS);
      made.bar.leave();
      expect(made.readState().focus).toEqual({ kind: "control", id: "entry" });
      made.bar.focused();
      expect(made.readState().focus).toBeNull();
    });

    it("keeps the focus a command asked for when another control arrives", () => {
      const made = createBar("status=failed&pool=east");
      made.bar.arrive(`${STATUS}:remove`);
      made.bar.remove(STATUS);
      const { focus } = made.readState();
      expect(focus).toEqual({ kind: "control", id: `${POOL}:field` });
      made.bar.arrive("entry");
      expect(made.readState().focus).toEqual(focus);
    });

    it("opens the list on a key that comes before focus is told", () => {
      const made = createBar();
      made.bar.press("entry", pressOf("ArrowDown"));
      const { suggestions } = made.readState();
      expect(suggestions).toMatchObject({ status: "open" });
      expect(suggestions).not.toMatchObject({ highlighted: null });
    });

    it("moves on from a chip that goes as focus reaches it", () => {
      const made = createBar("name__contains=a&name__contains__1=b");
      const entry = openPart(made, `${NAME}:value`);
      made.bar.type(entry, "b");
      made.bar.arrive("name__contains__1:value");
      expect(made.readState().clauses).toHaveLength(1);
      expect(made.readState().focus).toEqual({ kind: "control", id: "entry" });
    });

    it("ends the open clause for focus on any part of another chip", () => {
      const made = createBar("status=failed&name__contains=a");
      const entry = openPart(made, `${STATUS}:value`);
      // Its own parts are not elsewhere.
      made.bar.arrive(`${STATUS}:field`);
      expect(made.readState().tabStop).toBe(entry);
      made.bar.arrive(`${NAME}:operator`);
      expect(made.readOpen()).toBeNull();
      expect(made.readState()).toMatchObject({
        tabStop: `${NAME}:field`,
        focus: null,
      });
    });
  });

  describe("a page that rewrites the query as the bar writes it", () => {
    /** A bar over a page that clears every filter at the next change. */
    const createRewritten = (params: string) => {
      const made = createBar(params);
      const { query } = made.provider.store;
      return {
        ...made,
        clearAtNextChange: () => {
          const stop = query.state.subscribe(() => {
            stop();
            query.clear(["filter"]);
          });
        },
      };
    };
    const TWO = "cores__gte=1&cores__lte=3&name__contains=a";

    it("closes onto the entry, whichever command wrote it", () => {
      const commands: Readonly<
        Record<string, (made: ReturnType<typeof createRewritten>) => void>
      > = {
        commit: (made) => {
          openPart(made, `${NAME}:value`);
          made.type("b");
          made.clearAtNextChange();
          made.press("Enter");
        },
        bound: (made) => {
          openPart(made, `${RANGE}:lower`);
          made.type("2");
          made.clearAtNextChange();
          made.press("Tab");
        },
      };
      for (const run of Object.values(commands)) {
        const made = createRewritten(TWO);
        run(made);
        expect(made.readState()).toMatchObject({
          clauses: [],
          tabStop: "entry",
          focus: { kind: "control", id: "entry" },
        });
      }
      const merged = createRewritten("cores__gte=3&cores__lte=1");
      merged.clearAtNextChange();
      merged.bar.merge("cores__crossed-bounds");
      expect(merged.readState()).toMatchObject({
        clauses: [],
        focus: { kind: "control", id: "entry" },
      });
    });

    it("does nothing to a chip that went as another's edit applied", () => {
      const press = (run: (bar: QueryBar) => void) => {
        const made = createRewritten(`${TWO}&status=failed`);
        openPart(made, `${NAME}:value`);
        made.type("b");
        made.clearAtNextChange();
        run(made.bar);
        return made.readState().clauses;
      };
      expect(press((bar) => bar.remove(STATUS))).toEqual([]);
      expect(press((bar) => bar.remove(RANGE))).toEqual([]);
      expect(press((bar) => bar.edit(`${STATUS}:value`))).toEqual([]);
    });
  });
});
