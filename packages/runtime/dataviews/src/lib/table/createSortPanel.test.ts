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
import createSortPanel from "./createSortPanel.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "name", kind: "text", label: "Name" },
    { field: "cores", kind: "number", label: "Cores" },
    { field: "memory", kind: "number", label: "Memory" },
  ],
});
const messages = resolveMessages();

/** The panel over an address, whose source may refuse to order by nothing. */
const createHarness = ({ href = "/machines", needsOrder = false } = {}) => {
  const provider = createDataViewsProvider({
    collection: machines,
    source: createManualSource({
      capabilities: declare({
        sort: declareSort(["name", "cores", "memory"], 3),
      }),
      listRefusals: ({ slice }) =>
        needsOrder && slice.sort.length === 0
          ? [
              {
                part: "sort",
                code: "unsupported-combination",
                field: null,
                operator: null,
                reason: "rows need an order",
              },
            ]
          : [],
    }).source,
    navigation: createRecordingNavigation({ href }).navigation,
  });
  const announce = vi.fn();
  const controls = createSortPanel({
    provider,
    messages,
    names: resolveLabels(machines),
    announcer: { announce },
  });
  const heard = vi.fn();
  controls.state.subscribe(heard);
  return {
    announce,
    controls,
    heard,
    query: provider.store.query,
    read: controls.state.get,
  };
};

const asc = (field: string): SortTerm => ({ field, direction: "asc" });

describe("createSortPanel", () => {
  it("shows the ordering, and follows it only while observed", () => {
    const { controls, heard, query, read } = createHarness();
    const stop = controls.observe();
    query.setSort([asc("name")]);
    expect(read()).toMatchObject({ stated: [asc("name")], refusal: null });
    expect(heard).toHaveBeenCalledOnce();
    query.setSearch("alpha");
    expect(heard).toHaveBeenCalledOnce();
    stop();
    query.setSort([]);
    expect(heard).toHaveBeenCalledOnce();
  });

  it("publishes one command once, and follows new words", () => {
    const { controls, heard, read } = createHarness({
      href: "/machines?sort=name__asc&sort=cores__asc",
    });
    controls.observe();
    controls.change({ kind: "move", field: "cores", offset: -1 });
    expect(heard).toHaveBeenCalledOnce();
    controls.update({ messages: { ...messages, sortAbsent: "Sans ordre" } });
    controls.change({ kind: "remove", field: "cores" });
    controls.change({ kind: "remove", field: "name" });
    expect(read().summary).toBe("Sans ordre");
  });

  it("spells where a change leads until it is observed", () => {
    const { controls } = createHarness({ href: "/machines?sort=name__asc" });
    const change = { kind: "remove", field: "name" } as const;
    expect(controls.spellHref(change)).toBe("/machines?page=1&size=50");
    controls.observe();
    expect(controls.spellHref(change)).toBeNull();
  });

  it("asks for no focus where a change was refused, and dismisses the reason", () => {
    const { controls, read } = createHarness({
      href: "/machines?sort=name__asc",
      needsOrder: true,
    });
    controls.observe();
    controls.change({ kind: "remove", field: "name" });
    expect(read().refusal?.field).toBe("name");
    expect(read().focus).toBeNull();
    controls.dismissRefusal();
    expect(read().refusal).toBeNull();
  });

  describe("change", () => {
    it("asks for no focus as a heading's change is made", () => {
      const { controls, read } = createHarness();
      controls.change({ kind: "cycle", field: "name" });
      expect(read().stated).toEqual([asc("name")]);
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

    it.each([
      ["name", "cores:remove"],
      ["cores", "memory:remove"],
    ])("asks for focus on the term that takes the place of %s", (field, id) => {
      const { controls, read } = createHarness({
        href: "/machines?sort=name__asc&sort=cores__asc&sort=memory__asc",
      });
      controls.change({ kind: "remove", field });
      expect(read().focus).toMatchObject({ ids: [id, "panel"] });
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

    it("forgets which control had it once observed again", () => {
      const { controls, query, read } = createHarness({
        href: "/machines?sort=name__asc&sort=cores__asc",
      });
      const stop = controls.observe();
      controls.arrive("name:remove");
      stop();
      controls.observe();
      query.setSort([asc("cores")]);
      expect(read().focus).toBeNull();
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
});
