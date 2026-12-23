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
import { createDataViewsProvider } from "../provider/index.js";
import type { SortTerm } from "../query/index.js";
import createSortControls from "./createSortControls.js";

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
}: {
  readonly href?: string;
  readonly hasAddress?: boolean;
  readonly defaults?: readonly SortTerm[];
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
  const controls = createSortControls(context);
  const heard = vi.fn();
  controls.state.subscribe(heard);
  return {
    announce,
    context,
    controls,
    heard,
    query: provider.store.query,
    read: controls.state.get,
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
      expect(read().focus).toBeNull();
    });

    it("places a term in a direction", () => {
      const { controls, read } = createHarness();
      controls.change({ kind: "place", field: "name", direction: "desc" });
      expect(read().stated).toEqual([desc("name")]);
      expect(read().focus).toBeNull();
    });

    it("moves a term, asking for focus on the button pressed", () => {
      const { controls, read } = createHarness({
        href: "/machines?sort=name__asc&sort=cores__asc",
      });
      controls.change({ kind: "move", field: "cores", offset: -1 });
      expect(read().stated).toEqual([asc("cores"), asc("name")]);
      expect(read().focus).toEqual({
        kind: "first",
        ids: ["cores:up", "cores:remove", "panel"],
      });
      controls.change({ kind: "move", field: "cores", offset: 1 });
      expect(read().stated).toEqual([asc("name"), asc("cores")]);
      expect(read().focus).toMatchObject({
        ids: ["cores:down", "cores:remove", "panel"],
      });
      controls.focused();
      expect(read().focus).toBeNull();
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

    it("removes a term, asking for focus on the one now in its place", () => {
      const { controls, read } = createHarness({
        href: "/machines?sort=name__asc&sort=cores__asc",
      });
      controls.change({ kind: "remove", field: "name" });
      expect(read().stated).toEqual([asc("cores")]);
      expect(read().focus).toEqual({
        kind: "first",
        ids: ["cores:remove", "panel"],
      });
      controls.change({ kind: "remove", field: "cores" });
      expect(read().focus).toMatchObject({ ids: ["panel"] });
    });

    it("asks for focus on the last term when the one after it is gone", () => {
      const { controls, read } = createHarness({
        href: "/machines?sort=name__asc&sort=cores__asc",
      });
      controls.change({ kind: "remove", field: "cores" });
      expect(read().focus).toMatchObject({ ids: ["name:remove", "panel"] });
    });

    it("forgets a focus nobody took once observed again", () => {
      const { controls, read } = createHarness({
        href: "/machines?sort=name__asc",
      });
      controls.change({ kind: "remove", field: "name" });
      controls.observe();
      expect(read().focus).toBeNull();
    });
  });

  describe("focus as the ordering moves elsewhere", () => {
    const createFocused = (controlId: string) => {
      const harness = createHarness({
        href: "/machines?sort=name__asc&sort=cores__asc",
      });
      harness.controls.observe();
      harness.controls.arrive(controlId);
      return harness;
    };

    it("goes to the same term where the control does nothing any more", () => {
      const { query, read } = createFocused("name:down");
      query.setSort([asc("name")]);
      expect(read().focus).toEqual({
        kind: "first",
        ids: ["name:down", "name:remove", "panel"],
      });
    });

    it("goes to the term now in its place, then to the panel", () => {
      const { controls, query, read } = createFocused("name:remove");
      query.setSort([asc("cores")]);
      expect(read().focus).toMatchObject({ ids: ["cores:remove", "panel"] });
      controls.focused();
      controls.arrive("cores:remove");
      query.setSort([]);
      expect(read().focus).toMatchObject({ ids: ["panel"] });
    });

    it("follows a term to its new place", () => {
      const { query, read } = createFocused("cores:remove");
      query.setSort([asc("cores"), asc("name")]);
      expect(read().focus).toBeNull();
      query.setSort([asc("name")]);
      expect(read().focus).toMatchObject({ ids: ["name:remove", "panel"] });
    });

    it("stays where it is once it left, or was on no control", () => {
      const { controls, query, read } = createFocused("cores:up");
      controls.leave();
      query.setSort([asc("name")]);
      expect(read().focus).toBeNull();
      controls.arrive("panel");
      query.setSort([]);
      expect(read().focus).toBeNull();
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

  describe("spellHref", () => {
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
