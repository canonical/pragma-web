import { describe, expect, it, vi } from "vitest";
import {
  createManualSource,
  createRecordingNavigation,
  declare,
  declareSort,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import { resolveLabels } from "../labels/index.js";
import { resolveMessages } from "../messages/index.js";
import { createChannel } from "../observable/index.js";
import { createDataViewsProvider } from "../provider/index.js";
import type { SortTerm } from "../query/index.js";
import createSortControls from "./createSortControls.js";
import type { ColumnBase } from "./types.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "name", kind: "text", label: "Name" },
    { field: "cores", kind: "number", label: "Cores" },
    { field: "status", kind: "choices", options: ["failed", "running"] },
  ],
});
const messages = resolveMessages();

/** The controls over an address, and what they said. */
const createHarness = ({
  href = "/machines",
  hasAddress = true,
  defaults = [],
  columns,
}: {
  readonly href?: string;
  readonly hasAddress?: boolean;
  readonly defaults?: readonly SortTerm[];
  readonly columns?: readonly ColumnBase[];
} = {}) => {
  const provider = createDataViewsProvider({
    collection: machines,
    source: createManualSource({
      capabilities: declare({
        filter: { status: ["isAny"] },
        sort: { ...declareSort(["name", "cores"], 2), default: defaults },
      }),
    }).source,
    navigation: createRecordingNavigation(hasAddress ? { href } : {})
      .navigation,
  });
  const announce = vi.fn();
  const context = {
    provider,
    messages,
    names: resolveLabels(machines),
    announcer: { announce },
  };
  const shown = createChannel<{ readonly shown: readonly ColumnBase[] }>({
    shown: columns ?? [],
  });
  const controls = createSortControls(
    context,
    columns === undefined ? {} : { columns: shown },
  );
  const heard = vi.fn();
  controls.state.subscribe(heard);
  return {
    announce,
    context,
    controls,
    heard,
    query: provider.store.query,
    read: controls.state.get,
    show: (next: readonly ColumnBase[]) => {
      shown.set({ shown: next });
    },
  };
};

const asc = (field: string): SortTerm => ({ field, direction: "asc" });
const desc = (field: string): SortTerm => ({ field, direction: "desc" });
const spellTerm = (name: string, direction: "asc" | "desc"): string =>
  messages.sortTerm({ name, direction });

describe("createSortControls", () => {
  describe("the rules of a machine", () => {
    it("publishes nothing for a change that is not the ordering's", () => {
      const { controls, heard, query, read } = createHarness({
        href: "/machines?sort=name__asc",
      });
      controls.observe();
      heard.mockClear();
      const { places } = read();
      query.setPredicate({
        field: "status",
        operator: "isAny",
        operands: ["failed"],
      });
      expect(heard).not.toHaveBeenCalled();
      expect(read().places).toBe(places);
    });

    it("publishes one command once", () => {
      const { controls, heard } = createHarness();
      controls.observe();
      controls.change({ kind: "cycle", field: "name" });
      controls.change({ kind: "cycle", field: "cores", additive: true });
      heard.mockClear();
      controls.change({ kind: "move", field: "cores", offset: -1 });
      expect(heard).toHaveBeenCalledOnce();
    });

    it("subscribes only once observed, then shows what moved without saying it", () => {
      const { announce, controls, heard, query, read } = createHarness();
      expect(read().stated).toEqual([]);
      query.setSort([asc("name")]);
      expect(heard).not.toHaveBeenCalled();
      controls.observe();
      expect(heard).toHaveBeenCalledOnce();
      expect(read().stated).toEqual([asc("name")]);
      expect(announce).not.toHaveBeenCalled();
    });

    it("shares one subscription, which the last observer ends", () => {
      const { controls, heard, query } = createHarness();
      const stop = controls.observe();
      const stopOther = controls.observe();
      heard.mockClear();
      stop();
      stop();
      query.setSort([asc("name")]);
      expect(heard).toHaveBeenCalledOnce();
      stopOther();
      query.setSort([]);
      expect(heard).toHaveBeenCalledOnce();
    });

    it("follows new words, and costs nothing for the same ones", () => {
      const { announce, context, controls, heard, read } = createHarness();
      controls.observe();
      heard.mockClear();
      controls.update({});
      controls.update({
        messages: resolveMessages(),
        names: resolveLabels(machines),
        announcer: { announce },
      });
      expect(heard).not.toHaveBeenCalled();
      const announceDialog = vi.fn();
      controls.update({
        messages: { ...context.messages, sortAbsent: "Sans ordre" },
        announcer: { announce: announceDialog },
      });
      expect(heard).toHaveBeenCalledOnce();
      expect(read().summary).toBe("Sans ordre");
      controls.change({ kind: "cycle", field: "name" });
      expect(announce).not.toHaveBeenCalled();
      expect(announceDialog).toHaveBeenCalledOnce();
    });
  });

  describe("the ordering in force", () => {
    it("is the reader's, each field at its place", () => {
      const { read } = createHarness({
        href: "/machines?sort=cores__desc&sort=name__asc",
      });
      expect(read().stated).toEqual([desc("cores"), asc("name")]);
      expect([...read().places]).toEqual([
        ["cores", { direction: "desc", position: 1, count: 2 }],
        ["name", { direction: "asc", position: 2, count: 2 }],
      ]);
      expect(read().summary).toBe(
        messages.sortApplied([
          spellTerm("Cores", "desc"),
          spellTerm("Name", "asc"),
        ]),
      );
    });

    it("is the source's while the reader states none", () => {
      const { read } = createHarness({ defaults: [asc("name")] });
      expect(read().stated).toEqual([]);
      expect(read().places.get("name")?.position).toBe(1);
      expect(read().summary).toBe(
        messages.sortDefaulted([spellTerm("Name", "asc")]),
      );
    });

    it("is said to be absent where neither states one", () => {
      expect(createHarness().read()).toMatchObject({
        summary: messages.sortAbsent,
      });
    });
  });

  describe("change", () => {
    it("cycles a heading alone, or beside the others", () => {
      const { announce, controls, read } = createHarness();
      controls.change({ kind: "cycle", field: "name" });
      controls.change({ kind: "cycle", field: "cores", additive: true });
      expect(read().stated).toEqual([asc("name"), asc("cores")]);
      controls.change({ kind: "cycle", field: "cores" });
      expect(read().stated).toEqual([desc("cores")]);
      expect(announce).toHaveBeenLastCalledWith(read().summary, "ordering");
    });

    it("places a term in a direction", () => {
      const { controls, read } = createHarness();
      controls.change({ kind: "place", field: "name", direction: "desc" });
      expect(read().stated).toEqual([desc("name")]);
    });

    it("moves a term past its neighbour, and removes one", () => {
      const { controls, read } = createHarness({
        href: "/machines?sort=name__asc&sort=cores__asc",
      });
      controls.change({ kind: "move", field: "cores", offset: -1 });
      expect(read().stated).toEqual([asc("cores"), asc("name")]);
      controls.change({ kind: "remove", field: "cores" });
      expect(read().stated).toEqual([asc("name")]);
    });

    it("moves nothing past an end, nor a field that orders nothing", () => {
      const { controls, read } = createHarness({
        href: "/machines?sort=name__asc&sort=cores__asc",
      });
      const { stated } = read();
      controls.change({ kind: "move", field: "name", offset: -1 });
      controls.change({ kind: "move", field: "cores", offset: 1 });
      controls.change({ kind: "move", field: "status", offset: 1 });
      expect(read().stated).toEqual(stated);
    });
  });

  describe("a refused change", () => {
    it("keeps the ordering, and says why until it moves", () => {
      const { announce, controls, query, read } = createHarness();
      controls.observe();
      controls.change({ kind: "cycle", field: "status" });
      expect(read().stated).toEqual([]);
      const { refusal } = read();
      expect(refusal?.field).toBe("status");
      expect(announce).toHaveBeenLastCalledWith(refusal?.text, "sort-refusal");
      // A change that is not the ordering's leaves the reason standing.
      query.setPredicate({
        field: "status",
        operator: "isAny",
        operands: ["failed"],
      });
      expect(read().refusal).toBe(refusal);
      query.setSort([asc("name")]);
      expect(read().refusal).toBeNull();
      query.setSort([]);
      expect(read().refusal).toBeNull();
    });

    it("carries the column that was pressed, where two show one field", () => {
      const { controls, read } = createHarness();
      controls.change({ kind: "cycle", field: "status", column: "state" });
      expect(read().refusal).toMatchObject({
        field: "status",
        column: "state",
      });
      controls.change({ kind: "cycle", field: "status", column: "status" });
      expect(read().refusal?.column).toBe("status");
      controls.change({ kind: "cycle", field: "status" });
      expect(read().refusal?.column).toBeUndefined();
    });

    it("is forgotten once a change applies, or when dismissed", () => {
      const { controls, read } = createHarness();
      controls.change({ kind: "cycle", field: "status" });
      controls.change({ kind: "cycle", field: "name" });
      expect(read().refusal).toBeNull();
      controls.change({ kind: "cycle", field: "status" });
      expect(read().refusal).not.toBeNull();
      controls.dismissRefusal();
      expect(read().refusal).toBeNull();
    });
  });

  describe("the columns shown", () => {
    const NAME: ColumnBase = { id: "name" };
    const HOST: ColumnBase = { id: "host", field: "name" };
    const CORES: ColumnBase = { id: "cores", field: "cores" };

    it("claims the sort for the first of them that shows the first term", () => {
      const { controls, heard, read, show } = createHarness({
        href: "/machines?sort=name__asc&sort=cores__asc",
        columns: [CORES, HOST, NAME],
      });
      expect(read().primary).toBe("host");
      const stop = controls.observe();
      heard.mockClear();
      show([CORES, NAME]);
      expect(read().primary).toBe("name");
      show([CORES]);
      expect(read().primary).toBeNull();
      expect(heard).toHaveBeenCalledTimes(2);
      stop();
      show([NAME]);
      expect(heard).toHaveBeenCalledTimes(2);
    });

    it("changes nothing, and leads nowhere, for one no longer shown", () => {
      const { announce, controls, heard, read } = createHarness({
        columns: [NAME],
      });
      const gone = { kind: "cycle", field: "cores", column: "cores" } as const;
      expect(controls.spellHref(gone)).toBeNull();
      controls.change(gone);
      expect(read().stated).toEqual([]);
      expect(heard).not.toHaveBeenCalled();
      expect(announce).not.toHaveBeenCalled();
      expect(controls.spellHref({ ...gone, column: "name" })).not.toBeNull();
    });

    it("claims the sort for none of them, or where none are given", () => {
      expect(createHarness({ columns: [NAME] }).read().primary).toBeNull();
      const { read } = createHarness({ href: "/machines?sort=name__asc" });
      expect(read().primary).toBeNull();
    });

    it("lets a reason go for good once its column is hidden", () => {
      const { controls, read, show } = createHarness({
        columns: [NAME, CORES],
      });
      controls.observe();
      const refuse = { kind: "cycle", field: "status" } as const;
      controls.change({ ...refuse, column: "cores" });
      show([CORES]);
      expect(read().refusal).not.toBeNull();
      show([NAME]);
      expect(read().refusal).toBeNull();
      show([NAME, CORES]);
      expect(read().refusal).toBeNull();
      controls.change(refuse);
      show([]);
      expect(read().refusal).not.toBeNull();
    });
  });

  describe("spellHref", () => {
    it("is linked until observed, which says so, and never without an address", () => {
      const { controls, heard, read } = createHarness();
      expect(read().linked).toBe(true);
      controls.observe();
      expect(heard).toHaveBeenCalledOnce();
      expect(read().linked).toBe(false);
      expect(createHarness({ hasAddress: false }).read().linked).toBe(false);
    });

    it("spells where a change leads, on page one, and changes nothing", () => {
      const { controls, read } = createHarness({
        href: "/machines?sort=name__asc&page=3&size=50",
      });
      expect(controls.spellHref({ kind: "cycle", field: "name" })).toBe(
        "/machines?sort=name__desc&page=1&size=50",
      );
      expect(controls.spellHref({ kind: "remove", field: "name" })).toBe(
        "/machines?page=1&size=50",
      );
      expect(read().stated).toEqual([asc("name")]);
    });

    it("spells nothing once observed, even after the last observer stopped", () => {
      const { controls } = createHarness();
      const change = { kind: "cycle", field: "name" } as const;
      expect(controls.spellHref(change)).not.toBeNull();
      const stop = controls.observe();
      expect(controls.spellHref(change)).toBeNull();
      stop();
      expect(controls.spellHref(change)).toBeNull();
    });

    it("spells nothing without an address", () => {
      expect(
        createHarness({ hasAddress: false }).controls.spellHref({
          kind: "cycle",
          field: "name",
        }),
      ).toBeNull();
    });
  });
});
