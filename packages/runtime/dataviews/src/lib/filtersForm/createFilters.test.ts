import { describe, expect, it, vi } from "vitest";
import {
  buildFailedResult,
  buildPage,
  createManualSource,
  createRecordingNavigation,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import { createFilterInputs } from "../filter/index.js";
import { resolveLabels } from "../labels/index.js";
import { resolveMessages } from "../messages/index.js";
import {
  createDataViewsProvider,
  readProviderHost,
} from "../provider/index.js";
import type { Facet } from "../result/index.js";
import {
  declareCapabilities,
  type SourceCapabilities,
} from "../source/index.js";
import createFilters from "./createFilters.js";
import type { FiltersConfig, FiltersControl } from "./types.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "ready"] },
    { field: "zone", kind: "choices" },
    { field: "cpu", kind: "number", min: 0, max: 64 },
    { field: "owner", kind: "presence" },
    { field: "name", kind: "text" },
  ],
});

const everything = declareCapabilities(machines, {
  filter: { status: true, zone: true, cpu: true, owner: true, name: true },
  sort: { fields: ["cpu"], terms: 1 },
  facets: ["status", "zone"],
  search: ["name"],
});

const MARKED = ["status"];

/** The filters over a source answered by hand, observed as a page runs them. */
const drive = ({
  href = "/m",
  primary,
  capabilities = everything,
  isObserved = true,
}: {
  readonly href?: string;
  readonly primary?: FiltersConfig["primary"];
  readonly capabilities?: SourceCapabilities;
  readonly isObserved?: boolean;
} = {}) => {
  const recorded = createRecordingNavigation({ href });
  const manual = createManualSource<{ readonly id: string }>({ capabilities });
  const provider = createDataViewsProvider({
    collection: machines,
    source: manual.source,
    navigation: recorded.navigation,
    facets: (["status", "zone"] as const).filter((field) =>
      capabilities.facets.includes(field),
    ),
  });
  const inputs = createFilterInputs({ provider });
  const filters = createFilters(
    {
      provider,
      messages: resolveMessages({}),
      names: resolveLabels(machines, {}),
      announcer: { announce: () => {} },
    },
    { inputs, primary },
  );
  const listener = vi.fn();
  filters.state.subscribe(listener);
  const starts = [provider, inputs, filters];
  const stops = isObserved ? starts.map((part) => part.observe()) : [];
  listener.mockClear();
  const listAll = (): readonly FiltersControl[] => {
    const { controls, more } = filters.state.get();
    return [...controls, ...(more?.controls ?? [])];
  };
  return {
    ...recorded,
    manual,
    provider,
    inputs,
    filters,
    listener,
    stop: () => {
      for (const stop of stops) stop();
    },
    listFilter: () =>
      provider.store.query.state
        .get()
        .slice.filter.map(({ field, operator, operands }) =>
          [field, operator, ...operands].join(" "),
        ),
    listIds: () => filters.state.get().controls.map(({ id }) => id),
    listInside: () =>
      filters.state.get().more?.controls.map(({ id }) => id) ?? null,
    find: (id: string) => listAll().find((control) => control.id === id),
    readFocus: () => filters.state.get().focus,
    /** Answer the latest request with these facets. */
    answer: (facets: Readonly<Record<string, Facet>>) =>
      manual.readLatest().deliver({
        status: "succeeded",
        page: { ...buildPage([]), facets },
      }),
  };
};

const listValues = (...values: readonly string[]): Facet => ({
  kind: "values",
  values: values.map((value) => ({
    value,
    count: { kind: "exact", value: 1 },
  })),
});

describe("createFilters", () => {
  it("has a control for each field and operator the source offers", () => {
    expect(drive().listIds()).toEqual([
      "status:isAny",
      "cpu:gte",
      "cpu:lte",
      "owner:isSet",
      "name:0",
    ]);
    const capabilities = declareCapabilities(machines, {
      filter: { cpu: ["gte"] },
    });
    expect(drive({ capabilities }).listIds()).toEqual(["cpu:gte"]);
  });

  it("edits one set, publishing once for each choice", () => {
    const { filters, listener, listFilter } = drive();
    filters.choose("status:isAny:string:failed");
    expect(listFilter()).toEqual(["status isAny failed"]);
    expect(listener).toHaveBeenCalledTimes(1);
    filters.choose("status:isAny:string:ready");
    expect(listFilter()).toEqual(["status isAny failed ready"]);
    filters.choose("status:isAny:string:failed");
    filters.choose("status:isAny:string:ready");
    expect(listFilter()).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(4);
  });

  it("turns a set into the other in one step, and hands focus to the group", () => {
    const { filters, writes, listFilter, readFocus } = drive({
      href: "/m?status=failed",
    });
    const before = writes.length;
    filters.choose("status:isAny:switch");
    expect(listFilter()).toEqual(["status isNone failed"]);
    expect(writes).toHaveLength(before + 1);
    expect(readFocus()).toEqual({ kind: "control", id: "filters" });
    filters.focused();
    expect(readFocus()).toBeNull();
  });

  it("moves the conjunct it edits, wherever an edit has placed it", () => {
    const text = drive({ href: "/m?name__contains=a&name__contains__1=m" });
    // Its text sorts after the other's now, so it is the second there.
    text.filters.type("name:0", "z");
    text.filters.match("name:0:match", "is");
    expect(text.listFilter()).toEqual(["name contains m", "name is z"]);
    const set = drive({
      href: "/m?status=failed&status__isAny__1=failed&status__isAny__1=ready",
    });
    set.inputs.handles.status.isAny.set(["ready"]);
    set.filters.choose("status:isAny:switch");
    expect(set.listFilter()).toEqual([
      "status isAny failed ready",
      "status isNone ready",
    ]);
  });

  it("shows what an application's own control types into the same records", () => {
    const { inputs, find } = drive();
    inputs.handles.cpu.gte.edit("99");
    expect(find("cpu:gte")).toMatchObject({ value: "99", invalid: true });
  });

  it("applies text as it is typed, and keeps what applies while it cannot", () => {
    const { filters, listener, find, listFilter } = drive();
    filters.type("cpu:gte", "4");
    expect(listFilter()).toEqual(["cpu gte 4"]);
    expect(listener).toHaveBeenCalledTimes(1);
    filters.type("cpu:gte", "99");
    expect(listFilter()).toEqual(["cpu gte 4"]);
    expect(find("cpu:gte")).toMatchObject({
      value: "99",
      invalid: true,
      message:
        "99 is above the maximum of 64. The previous restriction still applies.",
    });
  });

  it("edits nothing while a native field holds a part of a value", () => {
    const { filters, listener, find } = drive({ href: "/m?cpu__gte=4" });
    filters.type("cpu:gte", "", false);
    expect(find("cpu:gte")).toMatchObject({ value: "4", message: null });
    expect(listener).not.toHaveBeenCalled();
  });

  it("clears a bound, and hands focus to its input", () => {
    const { filters, listFilter, readFocus } = drive({ href: "/m?cpu__gte=4" });
    filters.choose("cpu:gte:clear");
    expect(listFilter()).toEqual([]);
    expect(readFocus()).toEqual({ kind: "control", id: "cpu:gte" });
  });

  it("does nothing for a control that is not there", () => {
    const { filters, listener } = drive();
    filters.choose("gone");
    filters.choose("cpu:gte");
    filters.type("status:isAny:string:failed", "4");
    filters.match("cpu:gte", "is");
    expect(listener).not.toHaveBeenCalled();
  });

  it("matches by the operator chosen, before and after text applies", () => {
    const { filters, writes, find, listFilter, readFocus } = drive();
    filters.match("name:0:match", "startsWith");
    expect(find("name:0")).toMatchObject({ label: "name starts with" });
    expect(readFocus()).toBeNull();
    filters.type("name:0", "web");
    expect(listFilter()).toEqual(["name startsWith web"]);
    const before = writes.length;
    filters.match("name:0:match", "endsWith");
    expect(listFilter()).toEqual(["name endsWith web"]);
    expect(writes).toHaveLength(before + 1);
    expect(readFocus()).toEqual({ kind: "control", id: "name:0:match" });
  });

  it("follows text to where its control stands, under More filters too", () => {
    const href = "/m?name__contains=web&name__startsWith=a";
    const { filters, readFocus, listFilter } = drive({ href });
    filters.match("name:0:match", "endsWith");
    expect(listFilter()).toEqual(["name startsWith a", "name endsWith web"]);
    expect(readFocus()).toEqual({ kind: "control", id: "name:1:match" });
    const inside = drive({ primary: MARKED });
    inside.filters.setMoreOpen(true);
    inside.filters.type("name:0", "web");
    inside.filters.match("name:0:match", "is");
    expect(inside.readFocus()).toEqual({ kind: "control", id: "name:0:match" });
  });

  it("links the Clear of the last refused filter to the query spelled in full, until it is observed", () => {
    const readClear = (href: string, isObserved = false) =>
      drive({ href, isObserved }).filters.state.get().refusals.at(0)?.clear
        ?.href;
    expect(readClear("/m?tab=a&status=melted")).toBe("/m?tab=a&page=1&size=50");
    expect(readClear("/m?status=melted&cpu__gte=4")).toBe("/m?cpu__gte=4");
    expect(readClear("/m?status=melted", true)).toBeNull();
  });

  it("makes one step of history of what is typed until focus moves or the form is submitted", () => {
    const { filters, writes } = drive();
    const listModes = (run: () => void) => {
      const before = writes.length;
      run();
      return writes.slice(before).map(([, mode]) => mode);
    };
    filters.arrive("cpu:gte");
    expect(
      listModes(() => {
        filters.type("cpu:gte", "1");
        filters.type("cpu:gte", "12");
        // Told again of the same focus, nothing ends.
        filters.arrive("cpu:gte");
        filters.type("cpu:gte", "13");
      }),
    ).toEqual(["push", "replace", "replace"]);
    for (const end of [
      () => filters.arrive("cpu:lte"),
      filters.leave,
      filters.submit,
    ]) {
      end();
      expect(listModes(() => filters.type("cpu:gte", "1"))).toEqual(["push"]);
      expect(listModes(() => filters.type("cpu:gte", "2"))).toEqual([
        "replace",
      ]);
    }
  });

  describe("More filters", () => {
    it("keeps the fields not marked, those that restrict outside", () => {
      const { listIds, listInside } = drive({
        href: "/m?cpu__gte=4",
        primary: ["owner", "status"],
      });
      expect(listIds()).toEqual([
        "owner:isSet",
        "status:isAny",
        "cpu:gte",
        "cpu:lte",
      ]);
      // The zone's options are the server's, and none is listed yet.
      expect(listInside()).toEqual(["name:0"]);
    });

    it("keeps every control in its place while it is open", () => {
      const { filters, listIds, listInside } = drive({ primary: MARKED });
      filters.setMoreOpen(true);
      filters.type("cpu:gte", "4");
      // Told of the toggle after, it keeps the places it had.
      filters.setMoreOpen(true);
      expect(listIds()).toEqual(["status:isAny"]);
      expect(listInside()).toContain("cpu:gte");
      filters.setMoreOpen(false);
      expect(listIds()).toEqual(["status:isAny", "cpu:gte", "cpu:lte"]);
    });

    it("keeps how a text was chosen to match as its control moves out", () => {
      const { filters, find } = drive({ primary: MARKED });
      filters.setMoreOpen(true);
      filters.match("name:0:match", "endsWith");
      filters.setMoreOpen(false);
      expect(find("name:0")).toMatchObject({ label: "name ends with" });
      filters.type("name:0", "web");
      expect(find("name:0:match")).toBeUndefined();
      filters.choose("name:0:clear");
      expect(find("name:0")).toMatchObject({ label: "name ends with" });
    });

    it("stays while it is open, though nothing is left inside", () => {
      const capabilities = declareCapabilities(machines, {
        filter: { status: true },
      });
      const { filters, listInside } = drive({
        href: "/m?cpu__gte=4",
        primary: MARKED,
        capabilities,
      });
      expect(listInside()).toBeNull();
      filters.setMoreOpen(true);
      expect(filters.state.get().more).toEqual({ open: true, controls: [] });
    });

    it("lists a field its source no longer offers while it restricts, as it opened", () => {
      const capabilities = declareCapabilities(machines, {
        filter: { status: true, name: true },
      });
      const { filters, provider, listInside } = drive({
        primary: MARKED,
        capabilities,
      });
      filters.setMoreOpen(true);
      readProviderHost(provider).adopt(
        {
          slice: {
            ...provider.store.query.state.get().slice,
            filter: [{ field: "cpu", operator: "gte", operands: [4] }],
          },
          window: provider.store.query.state.get().window,
        },
        "adopt",
        null,
      );
      expect(listInside()).toEqual(["cpu:gte", "name:0"]);
    });

    it("places every control anew under other marks, and none under the same", () => {
      const { filters, listener } = drive({ primary: MARKED });
      filters.setMoreOpen(true);
      listener.mockClear();
      filters.update({ primary: ["status"] });
      filters.update({ messages: resolveMessages({}) });
      expect(listener).not.toHaveBeenCalled();
      filters.update({ primary: ["cpu"] });
      expect(filters.state.get().more).toMatchObject({ open: false });
      filters.update({ primary: undefined });
      expect(filters.state.get().more).toBeNull();
    });

    it("hands focus to the group when a field shown for its restriction loses it", () => {
      const { filters, readFocus } = drive({
        href: "/m?cpu__gte=4",
        primary: MARKED,
      });
      filters.choose("cpu:gte:clear");
      expect(readFocus()).toEqual({ kind: "control", id: "filters" });
    });

    it("hands focus to the input cleared where the field keeps its place", () => {
      const both = drive({
        href: "/m?cpu__gte=4&cpu__lte=8",
        primary: MARKED,
      });
      both.filters.choose("cpu:gte:clear");
      expect(both.readFocus()).toEqual({ kind: "control", id: "cpu:gte" });
      const open = drive({ href: "/m?cpu__gte=4", primary: MARKED });
      open.filters.setMoreOpen(true);
      open.filters.choose("cpu:gte:clear");
      expect(open.readFocus()).toEqual({ kind: "control", id: "cpu:gte" });
    });

    it("keeps a presence control in place while it has focus", () => {
      const { filters, listIds } = drive({
        href: "/m?owner__isSet=true",
        primary: MARKED,
      });
      filters.arrive("owner:isSet:set");
      filters.choose("owner:isSet:any");
      expect(listIds()).toEqual(["status:isAny", "owner:isSet"]);
      filters.leave();
      expect(listIds()).toEqual(["status:isAny"]);
    });

    it("keeps no presence control for focus it had before it was last observed", () => {
      const { filters, listIds, stop } = drive({
        href: "/m?owner__isSet=true",
        primary: MARKED,
      });
      filters.arrive("owner:isSet:set");
      filters.choose("owner:isSet:any");
      stop();
      filters.observe();
      expect(listIds()).toEqual(["status:isAny"]);
    });

    it("refuses a mark for a field the schema lacks", () => {
      expect(() => drive({ primary: ["nope"] })).toThrow(
        'the schema has no field "nope" to mark primary',
      );
    });
  });

  describe("facets", () => {
    it("lists the server's options as results list them, and drops none", () => {
      const { filters, manual, provider, answer, find, listInside } = drive({
        primary: MARKED,
      });
      expect(listInside()).not.toContain("zone:isAny");
      answer({ zone: listValues("a", "b") });
      expect(listInside()).toContain("zone:isAny");
      provider.store.query.setSearch("a");
      filters.choose("status:isAny:string:failed");
      answer({ zone: listValues("c") });
      expect(find("zone:isAny")).toMatchObject({
        options: [{ value: "a" }, { value: "b" }, { value: "c" }],
      });
      filters.choose("status:isAny:string:ready");
      manual.readLatest().deliver(buildFailedResult("down"));
      expect(find("zone:isAny")).toMatchObject({
        options: [{ value: "a" }, { value: "b" }, { value: "c" }],
      });
    });

    it("has nothing under More filters for a field no answer lists options of", () => {
      const capabilities = declareCapabilities(machines, {
        filter: { status: true, zone: true },
        facets: ["zone"],
      });
      const { filters } = drive({ capabilities, primary: MARKED });
      expect(filters.state.get().more).toBeNull();
    });

    it("counts only while the answer is to the filters and search that apply", () => {
      const { filters, provider, answer, find } = drive();
      const readCount = () => {
        const control = find("status:isAny");
        return control?.kind === "choices"
          ? control.options.at(0)?.count
          : undefined;
      };
      expect(readCount()).toBeNull();
      answer({ status: listValues("failed") });
      expect(readCount()).toBe("1");
      // Another order counts the same records.
      provider.store.query.setSort([{ field: "cpu", direction: "asc" }]);
      expect(readCount()).toBe("1");
      filters.choose("status:isAny:string:ready");
      expect(readCount()).toBeNull();
    });
  });

  describe("without scripts", () => {
    it("leads its links where its commands go, until it is observed", () => {
      const href = "/m?status=failed&cpu__gte=lots";
      const { filters, provider, inputs, find } = drive({
        href,
        isObserved: false,
      });
      expect(find("status:isAny")).toMatchObject({
        switch: {
          href: "/m?cpu__gte=lots&status__isNone=failed&page=1&size=50",
        },
      });
      expect(filters.state.get().refusals).toMatchObject([
        { clear: { href: "/m?status=failed" } },
      ]);
      for (const part of [provider, inputs, filters]) part.observe();
      expect(find("status:isAny")).toMatchObject({ switch: { href: null } });
      expect(filters.state.get().refusals).toMatchObject([
        { clear: { href: null } },
      ]);
    });

    it("carries every other parameter, from the first page, less the refused filters", () => {
      const { filters, move } = drive({
        href: "/m?tab=a&status=failed&cpu__gte=lots&sort=cpu__asc&page=3",
      });
      const listHidden = () =>
        filters.state
          .get()
          .hidden?.map(({ name, value }) => `${name}=${value}`);
      expect(listHidden()).toEqual([
        "tab=a",
        "sort=cpu__asc",
        "page=1",
        "size=50",
      ]);
      // The address moves without the query.
      move("tab=b&status=failed&cpu__gte=lots&sort=cpu__asc&page=3");
      expect(listHidden()).toContain("tab=b");
    });

    it("carries the page and size a refused window fell back to", () => {
      const { filters } = drive({ href: "/m?page=0&size=0" });
      expect(filters.state.get().hidden).toMatchObject([
        { name: "page", value: "1" },
        { name: "size", value: "50" },
      ]);
    });

    it("carries nothing without an address", () => {
      const provider = createDataViewsProvider({
        collection: machines,
        source: createManualSource<{ readonly id: string }>({
          capabilities: everything,
        }).source,
        facets: ["zone"],
      });
      const filters = createFilters(
        {
          provider,
          messages: resolveMessages({}),
          names: resolveLabels(machines, {}),
          announcer: { announce: () => {} },
        },
        { inputs: createFilterInputs({ provider }) },
      );
      const { hidden, controls } = filters.state.get();
      expect(hidden).toBeNull();
      expect(controls.every(({ name }) => name === null)).toBe(true);
    });
  });

  it("clears what a link was refused for, and hands focus on", () => {
    const { filters, navigation, readFocus } = drive({
      href: "/m?status=melted&cpu__gte=lots",
    });
    const listClears = () =>
      filters.state.get().refusals.map(({ clear }) => clear?.id ?? "");
    const [first = "", second = ""] = listClears();
    filters.choose(first);
    expect(navigation.read().toString()).toBe("cpu__gte=lots");
    expect(readFocus()).toEqual({ kind: "control", id: second });
    filters.choose(second);
    expect(listClears()).toEqual([]);
    expect(readFocus()).toEqual({ kind: "control", id: "filters" });
  });

  it("follows the query, and catches up when it is observed again", () => {
    const { filters, provider, inputs, listener, listIds, stop } = drive({
      primary: MARKED,
    });
    provider.store.query.setPredicate({
      field: "cpu",
      operator: "gte",
      operands: [4],
    });
    expect(listIds()).toContain("cpu:gte");
    filters.choose("cpu:gte:clear");
    stop();
    listener.mockClear();
    provider.store.query.setSearch("a");
    expect(listener).not.toHaveBeenCalled();
    inputs.observe();
    filters.observe();
    // Focus asked for before is asked for no more.
    expect(filters.state.get().focus).toBeNull();
  });
});
