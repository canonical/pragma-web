import { describe, expect, it } from "vitest";
import {
  attachServerPage,
  createStoryProvider,
  drawPage,
  expectNoAxeViolations,
  flushUpdates,
  renderOnServer,
  renderPrototypesPage,
  startScripts,
} from "../../../testing/index.js";

/** The machines, five to a page, with the facets the charts draw. */
const provide = () =>
  createStoryProvider({ query: "page=1&size=5", facets: ["status", "cores"] });

/** Every element of a page that matches, through each shadow root. */
const findAll = <TElement extends Element = HTMLElement>(
  root: ParentNode,
  selector: string,
): TElement[] => [
  ...root.querySelectorAll<TElement>(selector),
  ...[...root.querySelectorAll("*")].flatMap((element) =>
    element.shadowRoot === null
      ? []
      : findAll<TElement>(element.shadowRoot, selector),
  ),
];

/** Press the button for a renderer in the choice a switch names. */
const choose = (page: HTMLElement, choice: string, name: string): void => {
  const button = findAll(page, `.choice[aria-label="${choice}"] button`).find(
    ({ textContent }) => textContent === name,
  );
  if (button === undefined) throw new Error(`${choice} offers no ${name}`);
  button.click();
  flushUpdates(page);
};

describe("scripts take over the prototypes", () => {
  it("draws each on a server with its shadow root: the first renderer alone, no choice, and each chart with its table", () => {
    const markup = renderOnServer("prototypes", { provider: provide() });
    const count = (text: string): number => markup.split(text).length - 1;

    for (const tag of [
      "ds-renderer-switch",
      "ds-data-views-cards",
      "ds-data-views-chart",
      "ds-data-views-chart-with-table",
    ]) {
      expect(markup).toMatch(
        new RegExp(`<${tag}[^>]*><template shadowroot="open"`),
      );
    }
    // Before scripts a switch offers no choice: its first renderer stands.
    expect(markup).not.toContain('class="choice"');
    expect(count('data-renderer="table"')).toBe(1);
    expect(count('data-renderer="cards"')).toBe(0);
    expect(count('data-renderer="chart"')).toBe(1);
    // The switch's table alone, and the five cards of the cards themselves.
    expect(count('class="ds data-table-row"')).toBe(5);
    expect(count('role="listitem"')).toBe(5);
    // Two bar charts and a range chart, each with its numbers in a table.
    expect(count("<figure")).toBe(3);
    expect(count("<svg")).toBe(3);
    expect(count("<caption")).toBe(3);
  });

  it("draws first what the server drew, keeps every card and drawing, then offers the choices and enables the checkboxes", () => {
    const provider = provide();
    const page = attachServerPage(renderOnServer("prototypes", { provider }));
    const cards = findAll(page, ".data-card");
    const drawings = findAll(page, "svg.chart");
    expect(cards).toHaveLength(5);
    expect(drawings).toHaveLength(3);
    expect(findAll(page, ".choice")).toEqual([]);
    expect(
      findAll<HTMLInputElement>(page, 'input[type="checkbox"]').every(
        ({ disabled }) => disabled,
      ),
    ).toBe(true);

    // Throws where an element's first drawing is not the server's.
    startScripts(page, renderPrototypesPage({ provider }));

    expect(findAll(page, ".data-card")).toEqual(cards);
    expect(findAll(page, "svg.chart")).toEqual(drawings);
    expect(
      findAll<HTMLInputElement>(page, 'input[type="checkbox"]').some(
        ({ disabled }) => disabled,
      ),
    ).toBe(false);
    expect(
      findAll(page, ".choice button").map((button) =>
        button.getAttribute("aria-pressed"),
      ),
    ).toEqual(["true", "false", "true", "false"]);
  });

  it("draws the chosen renderer over the one selection, once scripts run", () => {
    const provider = provide();
    const page = attachServerPage(renderOnServer("prototypes", { provider }));
    startScripts(page, renderPrototypesPage({ provider }));
    const [row] = findAll<HTMLInputElement>(page, "tbody input");
    row?.click();
    flushUpdates(page);

    choose(page, "Show machines as", "Cards");

    expect(findAll(page, '[data-renderer="table"]')).toEqual([]);
    const card = findAll(page, '[data-renderer="cards"]')
      .at(0)
      ?.querySelector("ds-data-views-cards")
      ?.shadowRoot?.querySelector(".data-card");
    expect(card?.querySelector<HTMLInputElement>("input")?.checked).toBe(true);
    // The column's cell draws on the card as in the table's cell.
    expect(card?.querySelector("dd b")?.textContent).toBe("RUNNING");
  });

  it("breaks no accessibility rule, before scripts run and after, whichever renderer shows", async () => {
    await expectNoAxeViolations(
      attachServerPage(renderOnServer("prototypes", { provider: provide() })),
    );

    const page = drawPage(renderPrototypesPage({ provider: provide() }));
    await expectNoAxeViolations(page);
    choose(page, "Show machines as", "Cards");
    await expectNoAxeViolations(page);
    choose(page, "Show machines as", "Table");
    choose(page, "Show as", "Table");
    // The chart with its table shows its table, and its chart no longer.
    const [drawn] = findAll(page, "ds-data-views-chart-with-table");
    const root = drawn?.shadowRoot;
    if (root == null) throw new Error("no chart with its table is drawn");
    expect(findAll(root, '[data-renderer="table"]')).toHaveLength(1);
    expect(findAll(root, '[data-renderer="chart"]')).toEqual([]);
    await expectNoAxeViolations(page);
    // Four passes over a whole page: more than a moment on a busy machine.
  }, 60_000);
});
