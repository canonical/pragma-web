import { flushSync, hydrate, mount, unmount } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import Cells from "./Cells.fixtures.svelte";
import cellsHtml from "./Cells.server.html?raw";
import Children from "./Children.fixtures.svelte";
import childrenHtml from "./Children.server.html?raw";
import createMachineProvider from "./createMachineProvider.js";

const target = (html = "") => {
  document.body.innerHTML = `<div>${html}</div>`;
  return document.body.firstElementChild as HTMLElement;
};
const heads = () =>
  [...document.querySelectorAll("th")].map((th) => th.textContent);
const firstRow = () =>
  [...document.querySelectorAll("tbody tr:first-child > *")].map((td) =>
    td.textContent?.trim(),
  );

let app: Record<string, unknown> | undefined;
afterEach(() => {
  if (app) unmount(app);
  app = undefined;
});

describe.each([
  { name: "a column list with content", App: Cells, html: cellsHtml },
  { name: "columns as children", App: Children, html: childrenHtml },
])("$name", ({ App, html }) => {
  it("hydrates over the server's own cells", () => {
    const warn = vi.spyOn(console, "warn");
    const element = target(html);
    const cells = [...element.querySelectorAll("th, td, b, i, button")];
    app = hydrate(App, {
      target: element,
      props: { provider: createMachineProvider("size=5") },
    });
    flushSync();
    const after = [...element.querySelectorAll("th, td, b, i, button")];
    expect(after.length).toBe(cells.length);
    expect(after.every((cell, at) => cell === cells[at])).toBe(true);
    expect(warn.mock.calls).toEqual([]);
    warn.mockRestore();
  });
});

describe("content that comes and goes", () => {
  it("falls back to the value, in the column's own place", () => {
    let drawn = $state(false);
    const props = {
      provider: createMachineProvider("size=5"),
      get drawn() {
        return drawn;
      },
    };
    app = mount(Cells, { target: target(), props });
    flushSync();
    const plain = heads();
    expect(firstRow()[1]).toBe("running");
    drawn = true;
    flushSync();
    expect(heads()).toEqual(plain);
    expect(firstRow()[1]).toBe("RUNNING");
    // The other column over the same field keeps its own content.
    expect(firstRow()[4]).toBe("running");
    drawn = false;
    flushSync();
    expect(firstRow()[1]).toBe("running");
  });
});

describe("columns as children, on the client", () => {
  it("puts a column that appears later last, whatever its place", () => {
    let status = $state(false);
    const props = {
      provider: createMachineProvider("size=5"),
      get status() {
        return status;
      },
    };
    app = mount(Children, { target: target(), props });
    flushSync();
    expect(heads()).toEqual(["Host", "Label"]);
    status = true;
    flushSync();
    // Written between Host and Label.
    expect(heads()).toEqual(["Host", "Label", "Status"]);
  });

  it("does not follow children that change places", () => {
    let order: ("name" | "status" | "label")[] = $state.raw([
      "name",
      "status",
      "label",
    ]);
    const props = {
      provider: createMachineProvider("size=5"),
      get order() {
        return order;
      },
    };
    app = mount(Children, { target: target(), props });
    flushSync();
    order = ["label", "name", "status"];
    flushSync();
    expect(heads()).toEqual(["name", "status", "label"]);
  });
});
