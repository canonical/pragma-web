import { describe, expect, it, vi } from "vitest";
import {
  createManualSource,
  createRecordingNavigation,
  createStandInViewStore,
  declare,
  declareSort,
  readId,
  waitForState,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import { resolveLabels } from "../labels/index.js";
import { resolveMessages } from "../messages/index.js";
import { createMemoryPresentation } from "../presentation/index.js";
import { createDataViewsProvider } from "../provider/index.js";
import { createSavedViews, type ViewStore } from "../views/index.js";
import createColumnControls from "./createColumnControls.js";
import type {
  ArrangedSetting,
  ColumnBase,
  ColumnChange,
  ColumnControlsConfig,
} from "./types.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "name", kind: "text" }],
});
const messages = resolveMessages();

const NAME = { id: "name", rowHeader: true, header: { node: "Name" } };
const STATUS = { id: "status", header: { node: "Status" } };
const CORES = { id: "cores", header: { node: "Cores" } };
const COLUMNS = [NAME, STATUS, CORES];

type HeadedColumn = ColumnBase & {
  readonly header: { readonly node: string };
};

/** The controls of a table over an address, and what they said. */
const createHarness = ({
  table = "fleet",
  columns = COLUMNS,
  href = "/machines",
  hasAddress = true,
  viewStore,
}: {
  readonly table?: string | undefined;
  readonly columns?: readonly HeadedColumn[];
  readonly href?: string;
  readonly hasAddress?: boolean;
  readonly viewStore?: ViewStore;
} = {}) => {
  const { navigation, move } = createRecordingNavigation(
    hasAddress ? { href } : {},
  );
  const spell = vi.fn(navigation.spellHref);
  const provider = createDataViewsProvider({
    collection: machines,
    source: createManualSource().source,
    navigation: hasAddress ? { ...navigation, spellHref: spell } : navigation,
    ...(viewStore === undefined ? {} : { views: createSavedViews(viewStore) }),
  });
  const announce = vi.fn();
  const context = {
    provider,
    messages,
    names: resolveLabels(machines),
    announcer: { announce },
  };
  const config: ColumnControlsConfig<HeadedColumn, string> = {
    table,
    columns,
    sayHeading: (column, write) => write(column.header.node),
  };
  const controls = createColumnControls(context, config);
  const heard = vi.fn();
  controls.state.subscribe(heard);
  return {
    announce,
    config,
    context,
    controls,
    heard,
    move,
    provider,
    spell,
    read: controls.state.get,
    listShown: () => controls.state.get().shown.map(({ id }) => id),
    arrange: provider.store.preferences.arrange,
  };
};

/** A column's item, by the change it makes. */
const findItem = (
  setting: ArrangedSetting<ColumnBase> | undefined,
  change: ColumnChange,
) => setting?.items.find((item) => item.change === change);

describe("createColumnControls", () => {
  describe("the rules of a machine", () => {
    it("publishes nothing for a change that is not the columns'", () => {
      const { controls, heard, provider, arrange } = createHarness();
      controls.observe();
      heard.mockClear();
      provider.store.query.navigateWindow({ page: 2, cursor: null });
      arrange({ "table.other.hidden": ["status"] });
      expect(heard).not.toHaveBeenCalled();
    });

    it("keeps what a change left as it was", () => {
      const { controls, read } = createHarness();
      controls.observe();
      const before = read();
      controls.change("cores", "move-left");
      const after = read();
      expect(after.shown).not.toBe(before.shown);
      expect(after.geometry).toBe(before.geometry);
      const setting = (state: typeof before, id: string) =>
        state.settings.find(({ column }) => column.id === id);
      expect(setting(after, "name")).toBe(setting(before, "name"));
      expect(setting(after, "cores")).not.toBe(setting(before, "cores"));
    });

    it("hands each column on as it came, never a copy", () => {
      const { controls, read } = createHarness();
      const [header] = read().shown;
      expect(header).toBe(NAME);
      const renamed = { ...STATUS };
      controls.update({ columns: [NAME, renamed, CORES] });
      expect(read().shown.at(1)).toBe(renamed);
      expect(read().settings.at(1)?.column).toBe(renamed);
    });

    it("publishes one command once", () => {
      const { controls, heard } = createHarness();
      controls.observe();
      heard.mockClear();
      controls.change("status", "hide");
      expect(heard).toHaveBeenCalledOnce();
    });

    it("subscribes only once observed, then shows what moved without saying it", () => {
      const { announce, arrange, controls, heard, listShown } = createHarness();
      expect(listShown()).toEqual(["name", "status", "cores"]);
      arrange({ "table.fleet.hidden": ["status"] });
      expect(heard).not.toHaveBeenCalled();
      controls.observe();
      expect(heard).toHaveBeenCalledOnce();
      expect(listShown()).toEqual(["name", "cores"]);
      expect(announce).not.toHaveBeenCalled();
    });

    it("shares one subscription, which the last observer ends", () => {
      const { arrange, controls, heard } = createHarness();
      const stop = controls.observe();
      const stopOther = controls.observe();
      heard.mockClear();
      stop();
      stop();
      arrange({ "table.fleet.hidden": ["status"] });
      expect(heard).toHaveBeenCalledOnce();
      stopOther();
      arrange({ "table.fleet.hidden": [] });
      expect(heard).toHaveBeenCalledOnce();
    });

    it("follows new words, and costs nothing for the same ones", () => {
      const { announce, controls, heard } = createHarness();
      controls.observe();
      heard.mockClear();
      controls.update({});
      controls.update({ messages, columns: [...COLUMNS] });
      expect(heard).not.toHaveBeenCalled();
      const announceDialog = vi.fn();
      controls.update({
        announcer: { announce: announceDialog },
        sayHeading: (column, write) => write(`the ${column.id}`),
      });
      controls.change("status", "hide");
      expect(announce).not.toHaveBeenCalled();
      expect(announceDialog).toHaveBeenCalledWith(
        messages.columnHidden("the status"),
      );
    });
  });

  describe("the settings", () => {
    it("say which changes each column takes", () => {
      const { controls, read } = createHarness();
      controls.change("status", "hide");
      expect(
        read().settings.map(({ column, hidden, items }) => [
          column.id,
          hidden,
          items
            .filter(({ kind, disabled }) => kind === "change" && !disabled)
            .map(({ change }) => change),
        ]),
      ).toEqual([
        ["name", false, ["move-right"]],
        ["status", true, ["show"]],
        ["cores", false, ["hide", "move-left"]],
      ]);
    });

    it("never offer to hide the last column shown", () => {
      const { announce, controls, listShown, read } = createHarness({
        columns: [STATUS, CORES],
      });
      controls.change("status", "hide");
      expect(findItem(read().settings.at(1), "hide")?.disabled).toBe(true);
      announce.mockClear();
      controls.change("cores", "hide");
      expect(announce).not.toHaveBeenCalled();
      expect(listShown()).toEqual(["cores"]);
    });
  });

  describe("a control that is no menu", () => {
    /** A checkbox that shows a column, from its items alone. */
    const readCheckbox = (setting: ArrangedSetting<ColumnBase>) => {
      const item = findItem(setting, "hide") ?? findItem(setting, "show");
      return {
        checked: item?.change === "hide",
        locked: item?.kind === "always-shown" || item?.disabled === true,
        change: item?.change,
      };
    };

    it("shows a column with a checkbox, locked where that cannot change", () => {
      const { controls, read } = createHarness();
      controls.change("status", "hide");
      expect(read().settings.map(readCheckbox)).toEqual([
        { checked: true, locked: true, change: "hide" },
        { checked: false, locked: false, change: "show" },
        { checked: true, locked: false, change: "hide" },
      ]);
    });

    it("drags a column as far as its moves go", () => {
      const { controls, listShown, read } = createHarness();
      controls.change("name", "move-right");
      expect(listShown()).toEqual(["status", "name", "cores"]);
      const drag = () =>
        read().settings.find(({ column }) => column.id === "name");
      const move = findItem(drag(), "move-right");
      expect(move?.disabled).toBe(false);
      if (move !== undefined) controls.change("name", move.change);
      expect(listShown()).toEqual(["status", "cores", "name"]);
      expect(findItem(drag(), "move-right")?.disabled).toBe(true);
    });
  });

  describe("the headings", () => {
    /** Two types of machine, of which one has cores. */
    const typed = createCollection({
      identify: readId,
      fields: [
        { field: "name", kind: "text" },
        {
          field: "kind",
          kind: "choices",
          options: ["vm", "metal"],
          optionLabels: { vm: "Virtual machine" },
        },
        { field: "cores", kind: "number", appliesTo: ["vm"] },
      ],
      discriminator: "kind",
    });
    const createHeadings = (terms = 1) => {
      const provider = createDataViewsProvider({
        collection: typed,
        source: createManualSource({
          capabilities: declare({
            sort: { ...declareSort(["name", "cores"], terms) },
          }),
        }).source,
        navigation: createRecordingNavigation({}).navigation,
      });
      const columns: readonly ColumnBase[] = [
        { id: "name", rowHeader: true, sortable: true, resizable: true },
        { id: "size", field: "cores", sortable: true, resizable: true },
        { id: "kind", sortable: true, resizable: true },
      ];
      const context = {
        provider,
        messages,
        names: resolveLabels(typed),
        announcer: { announce: vi.fn() },
      };
      const controls = createColumnControls(context, {
        table: "fleet",
        columns,
        sayHeading: ({ id }, write) => write(id),
      });
      const read = (id: string) =>
        controls.state.get().headings.find(({ column }) => column.id === id);
      return { controls, provider, read };
    };

    it("say what each shown column's heading offers", () => {
      const { controls, read } = createHeadings();
      expect(read("size")).toMatchObject({
        field: "cores",
        sortable: true,
        resizable: true,
        appliesTo: messages.columnAppliesTo({ types: ["Virtual machine"] }),
      });
      // The source cannot order by it, and it is the last.
      expect(read("kind")).toMatchObject({
        field: "kind",
        sortable: false,
        resizable: false,
        appliesTo: null,
      });
      controls.change("size", "hide");
      expect(read("size")).toBeUndefined();
      expect(createHeadings(0).read("name")?.sortable).toBe(false);
    });

    it("offer to remove a sort the reader stated, and keep the others' data", () => {
      const { controls, provider, read } = createHeadings();
      controls.observe();
      const listSort = (id: string) =>
        read(id)?.menu?.sort.map((one) => one.id);
      expect(listSort("size")).toEqual(["asc", "desc"]);
      const name = read("name");
      provider.store.query.setSort([{ field: "cores", direction: "asc" }]);
      expect(listSort("size")).toEqual(["asc", "desc", "remove"]);
      expect(read("name")).toBe(name);
    });

    it("follow new words, for the types too", () => {
      const { controls, read } = createHeadings();
      controls.update({
        messages: {
          ...messages,
          sortAscending: "Croissant",
          columnAppliesTo: ({ types }) => `Pour ${types.join()}`,
        },
        names: resolveLabels(typed, { options: { kind: { vm: "VM" } } }),
      });
      expect(read("size")?.appliesTo).toBe("Pour VM");
      expect(read("size")?.menu?.sort.at(0)?.label).toBe("Croissant");
    });

    it("have no menu where a column can do nothing", () => {
      const { controls, read } = createHarness({ columns: [NAME] });
      expect(read().headings.at(0)?.menu).toBeNull();
      controls.update({ columns: [NAME, STATUS] });
      expect(read().headings.at(0)?.menu?.sort).toEqual([]);
    });
  });

  describe("change", () => {
    it("hides a column, asking for focus on the headings around it", () => {
      const { announce, controls, listShown, read } = createHarness();
      controls.change("status", "hide");
      expect(listShown()).toEqual(["name", "cores"]);
      expect(read().focus).toEqual({
        kind: "first",
        ids: ["heading:cores", "heading:name", "settings"],
      });
      expect(announce).toHaveBeenCalledWith(messages.columnHidden("Status"));
      controls.focused();
      expect(read().focus).toBeNull();
    });

    it("asks for focus on the nearest heading before the last one", () => {
      const { controls, read } = createHarness();
      controls.change("cores", "hide");
      expect(read().focus).toEqual({
        kind: "first",
        ids: ["heading:status", "heading:name", "settings"],
      });
    });

    it("shows and moves a column, saying where it stands", () => {
      const { announce, controls, listShown, read } = createHarness();
      controls.change("status", "hide");
      controls.focused();
      controls.change("status", "show");
      expect(announce).toHaveBeenLastCalledWith(
        messages.columnShown({ name: "Status", position: 2, total: 3 }),
      );
      controls.change("status", "move-right");
      expect(listShown()).toEqual(["name", "cores", "status"]);
      expect(announce).toHaveBeenLastCalledWith(
        messages.columnMoved({ name: "Status", position: 3, total: 3 }),
      );
      expect(read().focus).toBeNull();
    });

    it("says why the row's header and a column kept shown never hide", () => {
      const { announce, controls, listShown, read } = createHarness({
        columns: [NAME, { ...STATUS, hideable: false }, CORES],
      });
      expect(
        read().settings.map((setting) => findItem(setting, "hide")?.kind),
      ).toEqual(["always-shown", "always-shown", "change"]);
      controls.change("name", "hide");
      expect(announce).toHaveBeenLastCalledWith(
        messages.columnAlwaysShown("Name"),
      );
      controls.change("status", "hide");
      expect(announce).toHaveBeenLastCalledWith(
        messages.columnAlwaysShown("Status"),
      );
      expect(listShown()).toEqual(["name", "status", "cores"]);
    });

    it("does nothing for a move past an end or a column never declared", () => {
      const { announce, controls, heard } = createHarness();
      controls.observe();
      heard.mockClear();
      controls.change("name", "move-left");
      controls.change("missing", "hide");
      expect(heard).not.toHaveBeenCalled();
      expect(announce).not.toHaveBeenCalled();
    });

    it("forgets a focus nobody took once observed again", () => {
      const { controls, read } = createHarness();
      controls.change("status", "hide");
      controls.observe();
      expect(read().focus).toBeNull();
    });
  });

  describe("reset", () => {
    it("restores the declared columns, and says so once", () => {
      const { announce, controls, listShown, read } = createHarness();
      expect(read().resettable).toBe(false);
      controls.change("status", "hide");
      expect(read().resettable).toBe(true);
      announce.mockClear();
      controls.reset();
      controls.reset();
      expect(listShown()).toEqual(["name", "status", "cores"]);
      expect(read().resettable).toBe(false);
      expect(announce).toHaveBeenCalledExactlyOnceWith(
        messages.tableSettingsReset,
      );
    });
  });

  describe("a table without an id", () => {
    it("keeps its arrangement to itself, linked nowhere and never reset", () => {
      for (const table of [undefined, ""]) {
        const { controls, heard, listShown, provider, read } = createHarness();
        controls.update({ table });
        expect(
          controls.spellHref({ column: "status", change: "hide" }),
        ).toBeNull();
        controls.observe();
        heard.mockClear();
        controls.change("status", "hide");
        expect(heard).toHaveBeenCalledOnce();
        expect(listShown()).toEqual(["name", "cores"]);
        expect(provider.store.preferences.state.get().presentation).toEqual({});
        expect(read().resettable).toBe(false);
        controls.reset();
        expect(listShown()).toEqual(["name", "cores"]);
      }
    });

    it("is not what a whitespace id makes: that is a name", () => {
      const { controls, provider } = createHarness({ table: " " });
      controls.change("status", "hide");
      expect(provider.store.preferences.state.get().presentation).not.toEqual(
        {},
      );
    });

    it("keeps its arrangement past the machine where it is told to", () => {
      const { config, context } = createHarness();
      const unnamed = {
        ...config,
        table: undefined,
        preferences: createMemoryPresentation(),
      };
      createColumnControls(context, unnamed).change("status", "hide");
      const next = createColumnControls(context, unnamed);
      expect(next.state.get().shown).toEqual([NAME, CORES]);
    });
  });

  describe("the geometry", () => {
    it("stands while the widths declared are the same", () => {
      const { controls, read } = createHarness();
      const { geometry } = read();
      controls.update({ columns: COLUMNS.map((column) => ({ ...column })) });
      expect(read().geometry).toBe(geometry);
      expect(geometry.layout.get().declared["status"]).toEqual({
        kind: "flex",
        weight: 1,
        minPx: 96,
      });
    });

    it("is replaced for new widths and for another table, and watched", () => {
      const { arrange, controls, read } = createHarness();
      const stop = controls.observe();
      const { geometry } = read();
      controls.update({
        columns: [NAME, { ...STATUS, sizing: { kind: "fixed", px: 90 } }],
      });
      const next = read().geometry;
      expect(next).not.toBe(geometry);
      // A width set elsewhere ends the resize under way.
      next.interaction.startResize("status", 0, 90);
      arrange({ "table.fleet.width.status": 200 });
      expect(next.interaction.state.get().status).toBe("idle");
      controls.update({ table: "racks" });
      expect(read().geometry).not.toBe(next);
      stop();
    });
  });

  it("lets go of the widths it replaced", () => {
    const own = createMemoryPresentation();
    let watching = 0;
    const preferences = {
      ...own,
      state: {
        get: own.state.get,
        subscribe: (listener: () => void) => {
          const stop = own.state.subscribe(listener);
          watching += 1;
          return () => {
            watching -= 1;
            stop();
          };
        },
      },
    };
    const { config, context } = createHarness();
    const controls = createColumnControls(context, {
      ...config,
      table: undefined,
      preferences,
    });
    const stop = controls.observe();
    const before = watching;
    controls.update({
      columns: [NAME, { ...STATUS, sizing: { kind: "fixed", px: 90 } }],
    });
    expect(watching).toBe(before);
    stop();
    expect(watching).toBe(0);
  });

  it("follows another table id to that table's arrangement", () => {
    const { arrange, controls, listShown } = createHarness();
    arrange({ "table.racks.hidden": ["cores"] });
    controls.update({ table: "racks" });
    expect(listShown()).toEqual(["name", "status"]);
  });

  it("refuses two row headers and a malformed id, changing nothing", () => {
    const { controls, read } = createHarness();
    const before = read();
    expect(() =>
      controls.update({ columns: [NAME, { ...STATUS, rowHeader: true }] }),
    ).toThrow('columns "name" and "status" each head the row');
    expect(() => controls.update({ table: "\ud800" })).toThrow(
      "a lone surrogate names no key",
    );
    expect(read()).toBe(before);
  });

  describe("waiting", () => {
    it("says why nothing can change while the view a link opened is read", async () => {
      const { promise, resolve } =
        Promise.withResolvers<Awaited<ReturnType<ViewStore["list"]>>>();
      const viewStore = createStandInViewStore({ list: () => promise });
      const { controls, provider, read } = createHarness({
        href: "/machines?view=v1",
        viewStore,
      });
      expect(read().waiting).toBeNull();
      controls.observe();
      const release = provider.observe();
      expect(read().waiting).toBe(messages.columnsPending);
      // Each menu keeps its place, and nothing in it can be chosen.
      const { headings, settings } = read();
      for (const { menu } of headings) {
        expect(menu?.column.every(({ disabled }) => disabled)).toBe(true);
      }
      for (const { items } of settings) {
        expect(items.every(({ disabled }) => disabled)).toBe(true);
      }
      resolve({ views: [], unreadable: [] });
      await waitForState(
        controls.state.subscribe,
        () => read().waiting === null,
        "the views were listed",
      );
      release();
    });

    it("goes on waiting where the views could not be listed", async () => {
      const viewStore = createStandInViewStore({
        list: () => Promise.reject(new Error("down")),
      });
      const { controls, provider, read } = createHarness({
        href: "/machines?view=v1",
        viewStore,
      });
      controls.observe();
      const release = provider.observe();
      const views = provider.views;
      await waitForState(
        (listener) => views?.state.subscribe(listener) ?? (() => {}),
        () => views?.state.get().listing.status === "failed",
        "the listing failed",
      );
      expect(read().waiting).toBe(messages.columnsPending);
      release();
    });

    it("never holds a table without an id, nor a page that opened no view", () => {
      const viewStore = createStandInViewStore({
        list: () => new Promise(() => {}),
      });
      const unnamed = createHarness({ href: "/machines?view=v1", viewStore });
      unnamed.controls.update({ table: undefined });
      const plain = createHarness({ viewStore });
      for (const { controls, provider, read } of [unnamed, plain]) {
        const release = provider.observe();
        controls.observe();
        expect(read().waiting).toBeNull();
        release();
      }
    });
  });

  describe("spellHref", () => {
    it("is linked until observed, which says so, and only for a named table with an address", () => {
      const { controls, heard, read } = createHarness();
      expect(read().linked).toBe(true);
      controls.observe();
      expect(heard).toHaveBeenCalledOnce();
      expect(read().linked).toBe(false);
      expect(createHarness({ hasAddress: false }).read().linked).toBe(false);
      const unnamed = createHarness();
      unnamed.controls.update({ table: undefined });
      expect(unnamed.read().linked).toBe(false);
    });

    it("spells where a change leads, on the page as it stands", () => {
      const { controls, listShown } = createHarness({
        href: "/machines?page=2&size=50",
      });
      expect(controls.spellHref({ column: "status", change: "hide" })).toMatch(
        /^\/machines\?page=2&size=50&.*table\.fleet\.hidden=status$/,
      );
      expect(listShown()).toEqual(["name", "status", "cores"]);
      controls.change("status", "hide");
      expect(controls.spellHref("reset")).toBe("/machines?page=2&size=50");
      expect(
        controls.spellHref({ column: "status", change: "show" }),
      ).not.toContain("hidden=status");
    });

    it("spells the page's address once for every change, until it moves", () => {
      const { controls, move, provider, spell } = createHarness();
      controls.spellHref({ column: "status", change: "hide" });
      controls.spellHref({ column: "cores", change: "hide" });
      controls.spellHref("reset");
      expect(spell).toHaveBeenCalledOnce();
      move("tab=inventory");
      expect(controls.spellHref("reset")).toContain("tab=inventory");
      provider.store.query.navigateWindow({ size: 25 });
      expect(controls.spellHref("reset")).toContain("size=25");
    });

    it("spells nothing once observed, even after the last observer stopped", () => {
      const { controls } = createHarness();
      const change = { column: "status", change: "hide" } as const;
      expect(controls.spellHref(change)).not.toBeNull();
      const stop = controls.observe();
      expect(controls.spellHref(change)).toBeNull();
      stop();
      expect(controls.spellHref(change)).toBeNull();
    });

    it("spells nothing for a change that does nothing, or without an address", () => {
      expect(
        createHarness().controls.spellHref({
          column: "name",
          change: "hide",
        }),
      ).toBeNull();
      expect(
        createHarness({ hasAddress: false }).controls.spellHref("reset"),
      ).toBeNull();
    });
  });
});
