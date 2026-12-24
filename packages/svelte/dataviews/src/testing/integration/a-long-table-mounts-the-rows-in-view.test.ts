// @vitest-environment jsdom
import {
  installLayoutStandIn,
  installResizeObserverStandIn,
} from "@canonical/dataviews-core/testing";
import { flushSync, hydrate, mount, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createLongProvider,
  LongTablePage,
  loadServerPage,
  readDrawing,
} from "../../../testing/index.js";
import { virtualizeRows } from "../../lib/virtualization/index.js";

/** How many records the long page holds. */
const COUNT = 200;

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
    uninstall();
  });
  const listRows = () => [...container.querySelectorAll("tbody > tr")];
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

  it("hydrates a server's page of every row, then mounts the ones in view", async () => {
    const provider = createLongProvider(COUNT);
    const render = await loadServerPage("renderLongTablePage");
    container.innerHTML = render({ provider });
    const served = readDrawing(container);
    expect(listRows()).toHaveLength(COUNT);

    const apart = document.createElement("div");
    const afresh = mount(LongTablePage, { target: apart, props: { provider } });
    expect(readDrawing(apart)).toBe(served);
    unmount(afresh);

    page = hydrate(LongTablePage, { target: container, props: { provider } });
    expect(readDrawing(container)).toBe(served);
    flushSync();

    expect(listRows().length).toBeLessThan(COUNT);
  });
});
