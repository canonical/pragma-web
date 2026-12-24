// @vitest-environment jsdom
import { flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import {
  createFixtureProvider,
  MachinesPage,
  rows,
  shout,
} from "../../../testing/index.js";

/** The first machine's status, as each cell of the fixtures draws it. */
const first = rows.at(0)?.status ?? "running";

/** How the first row of a table draws its status, its second column. */
const readStatusCell = (table: string): string | undefined =>
  document
    .querySelector(`table[aria-label="${table}"] tbody tr`)
    ?.querySelectorAll(".ds.data-table-body-cell")
    .item(1)
    .innerHTML.replaceAll(/<!--.*?-->/g, "");

describe("column content follows its table", () => {
  let page: ReturnType<typeof mount> | null = null;
  const draw = (props: Record<string, unknown>): void => {
    page = mount(MachinesPage, {
      target: document.body,
      props: { provider: createFixtureProvider(), ...props },
    });
    flushSync();
  };
  afterEach(() => {
    if (page !== null) unmount(page);
    page = null;
  });

  it("draws a column's cell in place of its value, and its text without one", () => {
    draw({ content: "shouted" });
    expect(readStatusCell("Machines")).toBe(
      `<b data-selected="false">${shout(first)}</b>`,
    );
    if (page !== null) unmount(page);

    draw({ content: "none" });
    expect(readStatusCell("Machines")).toBe(first);
  });

  it("names a drawn heading's menu button by what the heading draws", () => {
    draw({ content: "none", headed: true });
    const button = document.querySelector<HTMLElement>(
      '[data-control="heading:status"] .data-table-header-menu',
    );
    const name = document.getElementById(
      button?.getAttribute("aria-labelledby") ?? "",
    );
    expect(name?.innerHTML.replaceAll(/<!--.*?-->/g, "")).toBe(
      "Column options for <i>Status</i>",
    );
  });

  it("draws the content that started last, and the other again once it goes", () => {
    let content = $state("both");
    page = mount(MachinesPage, {
      target: document.body,
      props: {
        provider: createFixtureProvider(),
        get content() {
          return content as "both" | "shouted";
        },
      },
    });
    flushSync();
    expect(readStatusCell("Machines")).toBe(`<i>${first}</i>`);

    content = "shouted";
    flushSync();

    expect(readStatusCell("Machines")).toBe(
      `<b data-selected="false">${shout(first)}</b>`,
    );
  });

  it("gives each of two tables over one list its own content", () => {
    draw({ twice: true });
    expect(readStatusCell("Machines")).toContain(shout(first));
    expect(readStatusCell("Again")).toBe(`<i>${first}</i>`);
  });

  it("gives a table nested in a cell none of the outer content", () => {
    draw({ nested: true });
    const inner = document.querySelector('table[aria-label^="Inside"]');
    expect(inner).not.toBeNull();
    expect(inner?.querySelector("b")).toBeNull();
    expect(inner?.textContent).toContain(first);
  });

  it("refuses the content of another list", () => {
    expect(() => draw({ content: "foreign" })).toThrow(
      "Column content must be used inside the table that shows its list of columns",
    );
  });
});
