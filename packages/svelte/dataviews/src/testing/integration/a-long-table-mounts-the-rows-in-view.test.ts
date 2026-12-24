// @vitest-environment jsdom
import {
  installLayoutStandIn,
  installResizeObserverStandIn,
} from "@canonical/dataviews-core/testing";
import { flushSync, hydrate, mount, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createLongProvider,
  LongTablePage,
  loadServerPage,
  readDrawing,
} from "../../../testing/index.js";
import { virtualizeRows } from "../../lib/virtualization/index.js";

/** How many records the long page holds. */
const COUNT = 200;

/** Where an application may draw a page, each empty. */
const PLACES = {
  "the document": () => document.body.appendChild(createHost()),
  "a detached element": () => createHost(),
  "a closed shadow root": () =>
    document.body.appendChild(createHost()).attachShadow({ mode: "closed" }),
};
const createHost = (): HTMLElement => {
  const host = document.createElement("div");
  host.className = "host";
  return host;
};

/** Count the table rows a piece of work creates, those it drops included. */
const countCreatedRows = (work: () => void): number => {
  let created = 0;
  // Svelte draws from templates, which it clones in one of two ways.
  const count = (copy: Node): Node => {
    if (copy instanceof HTMLTableRowElement) created += 1;
    if (copy instanceof Element || copy instanceof DocumentFragment) {
      created += copy.querySelectorAll("tr").length;
    }
    return copy;
  };
  const { cloneNode } = Node.prototype;
  const { importNode } = Document.prototype;
  const spies = [
    vi.spyOn(Node.prototype, "cloneNode").mockImplementation(function (
      this: Node,
      deep,
    ) {
      return count(cloneNode.call(this, deep));
    }),
    vi.spyOn(Document.prototype, "importNode").mockImplementation(function (
      this: Document,
      node,
      options,
    ) {
      return count(importNode.call(this, node, options));
    } as Document["importNode"]),
  ];
  try {
    work();
  } finally {
    for (const spy of spies) spy.mockRestore();
  }
  return created;
};

describe("a long table mounts the rows in view", () => {
  const container = document.createElement("div");
  document.body.append(container);
  let page: ReturnType<typeof mount> | null = null;
  let uninstall: () => void;
  beforeEach(() => {
    const observer = installResizeObserverStandIn();
    const removeLayout = installLayoutStandIn();
    uninstall = () => {
      observer.uninstall();
      removeLayout();
    };
  });
  afterEach(() => {
    if (page !== null) unmount(page);
    page = null;
    container.replaceChildren();
    for (const host of document.querySelectorAll(".host")) host.remove();
    uninstall();
  });
  const listRows = (within: ParentNode = container) => [
    ...within.querySelectorAll("tbody > tr"),
  ];
  /** Scroll the table, which jsdom lays out with no height, as a reader does. */
  const scrollTo = (table: HTMLElement, top: number): void => {
    Object.defineProperty(table, "clientHeight", { value: 320 });
    Object.defineProperty(table, "scrollTop", { value: top, writable: true });
    table.dispatchEvent(new Event("scroll"));
    flushSync();
  };

  it("refuses a height that is not a positive number", () => {
    for (const estimatedRowHeight of [0, -4, Number.NaN, Infinity]) {
      expect(() => virtualizeRows({ estimatedRowHeight })).toThrow(
        "virtualizeRows requires a positive estimatedRowHeight, in pixels",
      );
    }
  });

  it("mounts fewer rows than it holds, counts them all, and keeps the focused row", () => {
    page = mount(LongTablePage, {
      target: container,
      props: { provider: createLongProvider(COUNT) },
    });
    flushSync();
    const table = container.querySelector("table");
    if (table === null) throw new Error("expected a table");

    expect(table.classList.contains("bounded")).toBe(true);
    expect(table.getAttribute("aria-rowcount")).toBe(String(COUNT + 1));
    expect(listRows().length).toBeLessThan(COUNT);
    expect(listRows().at(0)?.getAttribute("aria-rowindex")).toBe("2");

    const checkbox = listRows().at(1)?.querySelector("input");
    checkbox?.focus();
    scrollTo(table, 3200);

    const indices = listRows().map((row) => row.getAttribute("aria-rowindex"));
    expect(indices).toContain("101");
    expect(indices).not.toContain("50");
    // The row that holds the focus stays, out of view as it is.
    expect(indices).toContain("3");
    expect(document.activeElement).toBe(checkbox);
    expect(listRows().length).toBeLessThan(COUNT);
  });

  it.each(Object.entries(PLACES))(
    "creates only the rows in view where no server drew the page, in %s",
    (_name, createPlace) => {
      const target = createPlace();

      const created = countCreatedRows(() => {
        page = mount(LongTablePage, {
          target,
          props: { provider: createLongProvider(COUNT) },
        });
        flushSync();
      });

      expect(listRows(target).length).toBeGreaterThan(0);
      expect(created).toBeLessThan(COUNT / 2);
    },
  );

  it.each(Object.entries(PLACES))(
    "hydrates a server's page of every row, then mounts the ones in view, in %s",
    async (_name, createPlace) => {
      const provider = createLongProvider(COUNT);
      const render = await loadServerPage("renderLongTablePage");
      const target = createPlace();
      target.innerHTML = render({ provider });
      const served = readDrawing(target);
      const servedRows = listRows(target);
      expect(servedRows).toHaveLength(COUNT);
      const warnings = vi.spyOn(console, "warn");
      const errors = vi.spyOn(console, "error");

      page = hydrate(LongTablePage, { target, props: { provider } });

      expect(readDrawing(target)).toBe(served);
      expect(listRows(target)).toEqual(servedRows);
      flushSync();
      const kept = listRows(target);
      expect(kept.length).toBeLessThan(COUNT);
      expect(servedRows).toEqual(expect.arrayContaining(kept));
      expect([...warnings.mock.calls, ...errors.mock.calls]).toEqual([]);
      warnings.mockRestore();
      errors.mockRestore();
    },
  );

  it("tells a table drawn over a server's page from one that is not, on one page", async () => {
    const provider = createLongProvider(COUNT);
    const render = await loadServerPage("renderLongTablePage");
    container.innerHTML = render({ provider });
    const beside = createHost();
    container.after(beside);

    const afresh = mount(LongTablePage, {
      target: beside,
      props: { provider: createLongProvider(COUNT) },
    });
    page = hydrate(LongTablePage, { target: container, props: { provider } });

    expect(listRows(beside).length).toBeLessThan(COUNT);
    expect(listRows()).toHaveLength(COUNT);
    unmount(afresh);
  });
});
