import { flushSync, hydrate, mount, unmount } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { machines } from "../types/api/examples/machines.js";
import createColumns from "./createColumns.js";
import createMachineProvider from "./createMachineProvider.js";
import Faults from "./Faults.fixtures.svelte";
import Lists from "./Lists.fixtures.svelte";
import listsHtml from "./Lists.server.html?raw";
import Swap from "./Swap.fixtures.svelte";

let app: Record<string, unknown> | undefined;
afterEach(() => {
  if (app) unmount(app);
  app = undefined;
  document.body.innerHTML = "";
});
const readRow = (table: Element | null) =>
  [
    ...(table?.querySelectorAll(
      ":scope > tbody > tr:first-child > .data-table-body-cell",
    ) ?? []),
  ].map((cell) => cell.textContent?.trim());

describe("content that is swapped", () => {
  const show = () => {
    const state = $state({
      compact: false,
      turn: 0,
      second: false,
      column: "label" as "label" | "name",
      extra: true,
    });
    const props = {
      provider: createMachineProvider("size=5"),
      get compact() {
        return state.compact;
      },
      get turn() {
        return state.turn;
      },
      get second() {
        return state.second;
      },
      get column() {
        return state.column;
      },
      get extra() {
        return state.extra;
      },
    };
    app = mount(Swap, { target: document.body, props });
    flushSync();
    const row = () => readRow(document.querySelector("table"));
    const set = (next: Partial<typeof state>) => {
      Object.assign(state, next);
      flushSync();
      return row();
    };
    return { row, set };
  };

  it("draws the new branch of an if, there and back", () => {
    const { row, set } = show();
    expect(row()[1]).toBe("FULL");
    expect(set({ compact: true })[1]).toBe("COMPACT");
    expect(set({ compact: false })[1]).toBe("FULL");
  });

  it("draws the content a key made again", () => {
    const { set } = show();
    expect(set({ turn: 1 })[3]).toBe("1 at 1");
  });

  it("draws the last of two to start, then the one left", () => {
    const { set } = show();
    expect(set({ second: true })[1]).toBe("SECOND");
    expect(set({ second: false })[1]).toBe("FULL");
  });

  it("moves with its column", () => {
    const { row, set } = show();
    expect(row()[2]).toBe("MOVES");
    const moved = set({ column: "name" });
    expect(moved[0]).toBe("MOVES");
    expect(moved[2]).toBe("even");
  });

  it("throws once a column over no field loses its cell", () => {
    const { set } = show();
    expect(() => set({ extra: false })).toThrow('The column "act"');
  });
});

describe("the list's own component", () => {
  const draw = (target: HTMLElement) =>
    ["First", "Second", "Own", "Given"].map((label) =>
      readRow(target.querySelector(`[aria-label="${label}"]`)),
    );

  it("fills the table it is in: one list twice, nested, and made here", () => {
    app = mount(Lists, {
      target: document.body,
      props: { provider: createMachineProvider("size=5") },
    });
    flushSync();
    const [first, second, own, given] = draw(document.body);
    expect(first?.[1]).toBe("first running");
    expect(first?.[5]).toBe("node-00");
    expect(second?.[1]).toBe("second running");
    expect(own?.[1]).toBe("own running");
    expect(given?.[1]).toBe("running");
    // The nested table shows the plain value: neither outer content is its own.
    expect(readRow(document.querySelector('[aria-label="Inner m-0"]'))).toEqual(
      ["node-00", "running", "even", "1", "running", "node-00"],
    );
  });

  it("hydrates over the server's cells", () => {
    const warn = vi.spyOn(console, "warn");
    document.body.innerHTML = `<div>${listsHtml}</div>`;
    const target = document.body.firstElementChild as HTMLElement;
    const before = [...target.querySelectorAll("*")];
    app = hydrate(Lists, {
      target,
      props: { provider: createMachineProvider("size=5") },
    });
    flushSync();
    const after = [...target.querySelectorAll("*")];
    expect(after.length).toBe(before.length);
    expect(after.every((element, at) => element === before[at])).toBe(true);
    expect(warn.mock.calls).toEqual([]);
    warn.mockRestore();
  });

  it("follows a list that is replaced", () => {
    const declare = (header: string) =>
      createColumns({
        collection: machines,
        columns: [{ field: "name" }, { field: "status", header }],
      });
    let given = $state.raw(declare("One"));
    app = mount(Lists, {
      target: document.body,
      props: {
        provider: createMachineProvider("size=5"),
        get given() {
          return given;
        },
      },
    });
    flushSync();
    const head = () =>
      document.querySelector('[aria-label="Given"] th:last-child b')
        ?.textContent;
    expect(head()).toBe("One");
    given = declare("Two");
    flushSync();
    expect(head()).toBe("Two");
  });
});

it.each([
  ["outside", "must be used inside a DataViewsTable"],
  ["list", "another list of columns"],
  ["collection", "declared over another collection"],
  ["extra", 'The column "act" shows no field'],
] as const)("throws: %s", (fault, words) => {
  expect(() => {
    mount(Faults, { target: document.body, props: { fault } });
    flushSync();
  }).toThrow(words);
});
