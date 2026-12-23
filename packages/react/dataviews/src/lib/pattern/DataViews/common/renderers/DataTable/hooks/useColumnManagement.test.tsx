/**
 * The column management hook's edges, driven directly: changes that change
 * nothing, what each change says, focus a hidden column leaves behind, and
 * destinations without a location. What a reader sees of it is tested
 * through the settings part.
 */

import { createMemoryNavigation } from "@canonical/dataviews-core";
import {
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import {
  buildMachine,
  buildStoredView,
  createMachineProvider,
  createStandInPersistor,
  createStandInViewStore,
  type MachineProvider,
  waitForState,
} from "@canonical/dataviews-core/testing";
import { act, render, renderHook, waitFor } from "@testing-library/react";
import { createRef, type ReactNode } from "react";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import type { HeadedDataTableColumn } from "../common/index.js";
import useColumnManagement from "./useColumnManagement.js";

const columns: readonly HeadedDataTableColumn[] = [
  { id: "name", header: "Name" },
  { id: "status", header: "Status" },
];

/** A table's scope over a provider, whose announcements go to `announce`. */
const scopeOf = (
  provider: MachineProvider,
  announce: (message: ReactNode) => void,
) => ({
  provider,
  messages: resolveMessages(),
  names: resolveLabels(provider.collection),
  announce,
});

/**
 * The hook over a provider, with a header row the test builds or none, and
 * an announcer that records what it is told.
 */
const mountHook = (
  row: HTMLTableRowElement | null = null,
  declared: readonly HeadedDataTableColumn[] = columns,
  table = "t",
) => {
  const { provider } = createMachineProvider({
    rows: [buildMachine("m-1", "a")],
  });
  const headerRow = createRef<HTMLTableRowElement>();
  Object.assign(headerRow, { current: row });
  const announce = vi.fn<(message: ReactNode) => void>();
  const hook = renderHook(() =>
    useColumnManagement(scopeOf(provider, announce), declared, headerRow, {
      id: table,
    }),
  );
  return { provider, hook, announce };
};

/**
 * A header row of cells, each by the column it heads, holding a button named
 * for it, or none.
 */
const buildHeaderRow = (
  cells: Readonly<Record<string, string | null>>,
): HTMLTableRowElement => {
  const row = document.createElement("tr");
  for (const [id, name] of Object.entries(cells)) {
    const cell = document.createElement("th");
    cell.dataset["control"] = `heading:${id}`;
    if (name !== null) {
      const button = document.createElement("button");
      button.textContent = name;
      cell.append(button);
    }
    row.append(cell);
  }
  document.body.append(row);
  onTestFinished(() => {
    row.remove();
  });
  return row;
};

describe("useColumnManagement", () => {
  it("says why no column can change while the view a link opened is listed", () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "a")],
      navigation: createMemoryNavigation({ params: "view=v1" }),
      views: createStandInViewStore({ list: () => new Promise(() => {}) }),
    });
    onTestFinished(provider.observe());
    const hook = renderHook(() =>
      useColumnManagement(
        scopeOf(provider, vi.fn()),
        columns,
        createRef<HTMLTableRowElement>(),
        { id: "t" },
      ),
    );
    expect(provider.views?.state.get().listing.status).toBe("pending");
    expect(hook.result.current).toHaveProperty(
      "waiting",
      "Columns can change once the linked view has loaded.",
    );
  });

  it("holds through a failed listing until a refresh shows the view", async () => {
    const view = buildStoredView({ query: "" });
    let listed = false;
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "a")],
      navigation: createMemoryNavigation({ params: "view=v1" }),
      views: createStandInViewStore({
        list: async () => {
          if (!listed) {
            throw new Error("offline");
          }
          return { views: [view], unreadable: [] };
        },
        get: async () => ({ status: "found", view }),
      }),
    });
    onTestFinished(provider.observe());
    const hook = renderHook(() =>
      useColumnManagement(
        scopeOf(provider, vi.fn()),
        columns,
        createRef<HTMLTableRowElement>(),
        { id: "t" },
      ),
    );
    await waitFor(() =>
      expect(provider.views?.state.get().listing.status).toBe("failed"),
    );
    expect(hook.result.current).toHaveProperty(
      "waiting",
      "Columns can change once the linked view has loaded.",
    );
    listed = true;
    act(() => provider.views?.refresh());
    await waitFor(() =>
      expect(hook.result.current).toHaveProperty("waiting", null),
    );
  });

  it("never waits for a table keeping its arrangement to itself", () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "a")],
      navigation: createMemoryNavigation({ params: "view=v1" }),
      views: createStandInViewStore({ list: () => new Promise(() => {}) }),
    });
    onTestFinished(provider.observe());
    const hook = renderHook(() =>
      useColumnManagement(
        scopeOf(provider, vi.fn()),
        columns,
        createRef<HTMLTableRowElement>(),
      ),
    );
    expect(hook.result.current).toHaveProperty("waiting", null);
  });

  it("offers no reset to a table keeping its arrangement to itself", () => {
    const { provider } = createMachineProvider();
    // Another table's keys under the name an unnamed table keeps its own.
    provider.store.preferences.arrange({ "table.table.hidden": ["status"] });
    const announce = vi.fn();
    const { result } = renderHook(() =>
      useColumnManagement(
        scopeOf(provider, announce),
        columns,
        createRef<HTMLTableRowElement>(),
      ),
    );
    expect(result.current.resettable).toBe(false);
    act(() => {
      result.current.resetColumns();
    });
    expect(provider.store.preferences.state.get().own).toEqual({
      "table.table.hidden": ["status"],
    });
    expect(announce).not.toHaveBeenCalled();
  });

  it("says nothing once the view a link opened is shown", async () => {
    const view = buildStoredView({ query: "" });
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "a")],
      navigation: createMemoryNavigation({ params: "view=v1" }),
      views: createStandInViewStore({
        list: async () => ({ views: [view], unreadable: [] }),
        get: async () => ({ status: "found", view }),
      }),
    });
    onTestFinished(provider.observe());
    const hook = renderHook(() =>
      useColumnManagement(
        scopeOf(provider, vi.fn()),
        columns,
        createRef<HTMLTableRowElement>(),
        { id: "t" },
      ),
    );
    await waitFor(() =>
      expect(provider.views?.state.get().current?.id).toBe("v1"),
    );
    expect(hook.result.current).toHaveProperty("waiting", null);
  });

  it("says nothing while views are listed and the location opens none", () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "a")],
      navigation: createMemoryNavigation(),
      views: createStandInViewStore({ list: () => new Promise(() => {}) }),
    });
    onTestFinished(provider.observe());
    const hook = renderHook(() =>
      useColumnManagement(
        scopeOf(provider, vi.fn()),
        columns,
        createRef<HTMLTableRowElement>(),
        { id: "t" },
      ),
    );
    expect(provider.views?.state.get().listing.status).toBe("pending");
    expect(hook.result.current).toHaveProperty("waiting", null);
  });

  it("changes nothing and announces nothing for a column it does not declare or a change that does nothing", () => {
    const { provider, hook, announce } = mountHook();
    act(() => {
      hook.result.current.changeColumn("region", "hide");
      hook.result.current.changeColumn("name", "move-left");
      hook.result.current.changeColumn("name", "show");
      hook.result.current.resetColumns();
    });
    expect(provider.store.preferences.state.get().presentation).toEqual({});
    expect(announce).not.toHaveBeenCalled();
    expect(hook.result.current.resettable).toBe(false);
  });

  it("resets the table's settings in one clear, onto the open view as saved", async () => {
    const view = buildStoredView({
      query: "",
      presentation: { "table.t.hidden": ["status"] },
    });
    const clears: (readonly string[] | undefined)[] = [];
    let patches = 0;
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "a")],
      navigation: createMemoryNavigation({ params: "view=v1" }),
      views: createStandInViewStore({
        list: async () => ({ views: [view], unreadable: [] }),
        get: async () => ({ status: "found", view }),
      }),
      persistor: createStandInPersistor({
        patchPresentation: async () => {
          patches += 1;
          return { status: "saved" };
        },
        clearPresentation: async (_target, scopes) => {
          clears.push(scopes);
          return { status: "saved" };
        },
      }),
    });
    onTestFinished(provider.observe());
    const { preferences } = provider.store;
    const announce = vi.fn<(message: ReactNode) => void>();
    const hook = renderHook(() =>
      useColumnManagement(
        scopeOf(provider, announce),
        columns,
        createRef<HTMLTableRowElement>(),
        { id: "t" },
      ),
    );
    await waitForState(
      preferences.state.subscribe,
      () =>
        preferences.state.get().presentation["table.t.hidden"] !== undefined,
      "the view's arrangement drawn",
    );
    act(() => {
      hook.result.current.changeColumn("status", "show");
    });
    expect(hook.result.current.resettable).toBe(true);
    const patched = patches;
    act(() => {
      hook.result.current.resetColumns();
    });
    expect(preferences.state.get()).toMatchObject({
      presentation: { "table.t.hidden": ["status"] },
      own: {},
    });
    expect(provider.store.query.state.get().view).toBe("v1");
    expect(clears).toEqual([["table.t"]]);
    expect(patches).toBe(patched);
    expect(announce).toHaveBeenLastCalledWith("Table settings reset");
    expect(hook.result.current.resettable).toBe(false);
  });

  it.each(["a.b", "order"])(
    "resets the settings of a table with id %s, spelled as its keys are",
    (table) => {
      const { provider, hook } = mountHook(null, columns, table);
      act(() => {
        hook.result.current.changeColumn("status", "hide");
      });
      expect(hook.result.current.resettable).toBe(true);
      act(() => {
        hook.result.current.resetColumns();
      });
      expect(provider.store.preferences.state.get().presentation).toEqual({});
      expect(hook.result.current.resettable).toBe(false);
    },
  );

  it("lists each shown column's heading, and what the settings offer of it", () => {
    const { hook } = mountHook();
    const { headings, settings } = hook.result.current;
    expect(headings.map(({ column }) => column.header)).toEqual([
      "Name",
      "Status",
    ]);
    expect(
      settings.at(1)?.items.map(({ change, disabled }) => [change, disabled]),
    ).toEqual([
      ["hide", false],
      ["move-left", false],
      ["move-right", true],
    ]);
  });

  it("spells no destination without a location", () => {
    const { hook } = mountHook();
    expect(hook.result.current.linked).toBe(false);
    expect(hook.result.current.spellHref("reset")).toBeNull();
  });

  it("spells no destination for a table keeping its arrangement to itself", () => {
    const { provider } = createMachineProvider({
      navigation: createMemoryNavigation(),
    });
    const { result } = renderHook(() =>
      useColumnManagement(
        scopeOf(provider, () => {}),
        columns,
        createRef<HTMLTableRowElement>(),
      ),
    );
    expect(result.current.linked).toBe(false);
    expect(result.current.spellHref("reset")).toBeNull();
  });

  it("says where each change leaves the column, in the messages' words", () => {
    const { hook, announce } = mountHook();
    act(() => {
      hook.result.current.changeColumn("status", "move-left");
    });
    expect(announce).toHaveBeenLastCalledWith(
      "Status moved to position 1 of 2",
    );
    act(() => {
      hook.result.current.changeColumn("status", "hide");
    });
    expect(announce).toHaveBeenLastCalledWith("Status hidden");
    act(() => {
      hook.result.current.changeColumn("status", "show");
    });
    expect(announce).toHaveBeenLastCalledWith("Status shown, position 1 of 2");
    expect(hook.result.current.resettable).toBe(true);
    act(() => {
      hook.result.current.resetColumns();
    });
    expect(announce).toHaveBeenLastCalledWith("Table settings reset");
  });

  it("puts a heading that is no text into the sentence as it is drawn", () => {
    const { hook, announce } = mountHook(null, [
      { id: "name", header: <em>Name</em> },
      { id: "status", header: "Status" },
    ]);
    act(() => {
      hook.result.current.changeColumn("name", "hide");
    });
    const { container } = render(announce.mock.lastCall?.[0]);
    expect(container.innerHTML).toBe("<em>Name</em> hidden");
  });

  it("keeps the columns shown at one reference until one says something else", () => {
    const { provider } = createMachineProvider();
    const scope = scopeOf(provider, vi.fn());
    const { result, rerender } = renderHook(
      ({ declared }) =>
        useColumnManagement(scope, declared, createRef<HTMLTableRowElement>(), {
          id: "t",
        }),
      { initialProps: { declared: columns } },
    );
    const { shown, settings } = result.current;
    act(() => {
      provider.store.preferences.arrange({ "table.t.width.name": 180 });
    });
    rerender({ declared: columns.map((column) => ({ ...column })) });
    expect(result.current.shown).toBe(shown);
    expect(result.current.settings).toBe(settings);
    rerender({ declared: [{ id: "name", header: "Host" }] });
    expect(result.current.shown).toEqual([{ id: "name", header: "Host" }]);
  });

  it("keeps a table without an id as it is arranged when its provider changes", () => {
    const { result, rerender } = renderHook(
      ({ scope }) =>
        useColumnManagement(scope, columns, createRef<HTMLTableRowElement>()),
      {
        initialProps: {
          scope: scopeOf(createMachineProvider().provider, vi.fn()),
        },
      },
    );
    act(() => {
      result.current.changeColumn("status", "hide");
    });
    rerender({ scope: scopeOf(createMachineProvider().provider, vi.fn()) });
    expect(result.current.shown.map(({ id }) => id)).toEqual(["name"]);
  });

  it("says a column that cannot be hidden is always shown, and changes nothing", () => {
    const { provider, hook, announce } = mountHook(null, [
      { id: "name", header: "Name", hideable: false },
      { id: "status", header: "Status" },
    ]);
    act(() => {
      hook.result.current.changeColumn("name", "hide");
    });
    expect(announce).toHaveBeenCalledExactlyOnceWith("Name is always shown");
    expect(provider.store.preferences.state.get().presentation).toEqual({});
  });

  it("says every column refused in one moment, not the last alone", () => {
    const { hook, announce } = mountHook(null, [
      { id: "name", header: "Name", hideable: false },
      { id: "status", header: "Status", hideable: false },
    ]);
    act(() => {
      hook.result.current.changeColumn("name", "hide");
      hook.result.current.changeColumn("status", "hide");
    });
    // Each column is its own subject: neither refusal stands for the other.
    expect(announce).toHaveBeenCalledTimes(2);
    expect(announce).toHaveBeenNthCalledWith(1, "Name is always shown");
    expect(announce).toHaveBeenNthCalledWith(2, "Status is always shown");
  });

  it("moves the focus a hidden column took with it to the header control standing where it stood", () => {
    const row = buildHeaderRow({ name: "Name" });
    const { hook } = mountHook(row);
    act(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      hook.result.current.changeColumn("status", "hide");
    });
    // The column stood second; one control is left, so the last takes it.
    expect(row.querySelector("button")).toHaveFocus();
  });

  it("walks past headings holding no control, the nearest after then before, never to the settings first", () => {
    const declared: readonly HeadedDataTableColumn[] = [
      { id: "gone", header: "Gone" },
      { id: "bare", header: "Bare" },
      { id: "after", header: "After" },
    ];
    const row = buildHeaderRow({ bare: null, after: "After" });
    const settings = document.createElement("th");
    settings.dataset["control"] = "settings";
    settings.append(document.createElement("button"));
    row.append(settings);
    const { hook } = mountHook(row, declared);
    act(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      hook.result.current.changeColumn("gone", "hide");
    });
    // The first heading, standing where the hidden column stood, holds no
    // control: the nearest after it holding one takes it, not the settings.
    expect(row.querySelector("button")).toHaveFocus();
    expect(row.querySelector("button")?.textContent).toBe("After");
  });

  it("walks back to the nearest heading before where the hidden column stood, not the farthest", () => {
    const declared: readonly HeadedDataTableColumn[] = [
      { id: "far", header: "Far" },
      { id: "near", header: "Near" },
      { id: "gone", header: "Gone" },
      { id: "bare", header: "Bare" },
    ];
    const row = buildHeaderRow({ far: "Far", near: "Near", bare: null });
    const { hook } = mountHook(row, declared);
    act(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      hook.result.current.changeColumn("gone", "hide");
    });
    // Nothing from where it stood onward holds a control: the heading just
    // before it does, and takes the focus.
    expect(document.activeElement?.textContent).toBe("Near");
  });

  it("leaves focus on the heading that has it when another column is hidden", () => {
    const declared = ["name", "status", "cores"].map((id) => ({
      id,
      header: id,
    }));
    const row = buildHeaderRow({ name: "Name", cores: "Cores" });
    const { hook } = mountHook(row, declared);
    const name = row.querySelector("button");
    act(() => {
      name?.focus();
      hook.result.current.changeColumn("status", "hide");
    });
    expect(name).toHaveFocus();
  });

  it("says nothing when the last shown column, hideable, is asked to hide", () => {
    const { hook, announce } = mountHook();
    act(() => {
      hook.result.current.changeColumn("name", "hide");
    });
    act(() => {
      hook.result.current.changeColumn("status", "hide");
    });
    // Only the first hide changed anything; a refused hide of a hideable
    // column is not "always shown".
    expect(announce).toHaveBeenCalledExactlyOnceWith("Name hidden");
  });

  it("leaves focus that is somewhere, and has nowhere to put focus that is not", () => {
    const row = buildHeaderRow({ name: "Name" });
    const elsewhere = document.createElement("button");
    document.body.append(elsewhere);
    onTestFinished(() => {
      elsewhere.remove();
    });
    const { hook } = mountHook(row);
    act(() => {
      elsewhere.focus();
      hook.result.current.changeColumn("status", "hide");
    });
    expect(elsewhere).toHaveFocus();
    act(() => {
      hook.result.current.changeColumn("status", "show");
    });
    // A header cell with no control, and a table with no header row.
    const bare = mountHook(buildHeaderRow({ name: null }));
    act(() => {
      elsewhere.blur();
      bare.hook.result.current.changeColumn("status", "hide");
    });
    expect(document.body).toHaveFocus();
    const unmounted = mountHook(null);
    act(() => {
      unmounted.hook.result.current.changeColumn("status", "hide");
    });
    expect(
      unmounted.provider.store.preferences.state.get().presentation,
    ).toEqual({
      "table.t.hidden": ["status"],
    });
  });
});
