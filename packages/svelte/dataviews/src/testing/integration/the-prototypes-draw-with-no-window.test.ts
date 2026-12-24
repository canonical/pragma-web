import { describe, expect, it } from "vitest";
import {
  createPrototypesProvider,
  loadServerPage,
} from "../../../testing/index.js";

/** How many times a page's markup opens an element of a name. */
const count = (markup: string, name: string): number =>
  markup.split(new RegExp(`<${name}[ >]`)).length - 1;

// This file names no environment, so it runs as a server does.
describe("the prototypes draw with no window", () => {
  it("runs where a server does", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");
  });

  it("draws the first renderer of each switch alone, the cards and both charts", async () => {
    const render = await loadServerPage("renderPrototypesPage");

    const markup = render({ provider: createPrototypesProvider() });

    // Before scripts a switch offers no choice: its first renderer stands.
    expect(markup).not.toContain('class="choice"');
    expect(markup).toContain('data-renderer="table"');
    expect(markup).not.toContain('data-renderer="cards"');
    expect(markup).toContain('data-renderer="chart"');
    // The switch's table alone, and five cards of the standalone cards.
    expect(markup.split('class="ds data-table-row"')).toHaveLength(6);
    expect(markup.split('role="listitem"')).toHaveLength(6);
    // Two bar charts and a range chart, each with its numbers in a table.
    expect(count(markup, "svg")).toBe(3);
    expect(count(markup, "figure")).toBe(3);
    expect(count(markup, "caption")).toBe(3);
  });
});
