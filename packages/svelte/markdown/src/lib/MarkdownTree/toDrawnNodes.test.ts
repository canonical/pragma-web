import type { ElementContent } from "hast";
import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import toDrawnNodes from "./toDrawnNodes.js";

const Probe = (() => ({})) as unknown as Component;

/** An element holding the given children. */
function element(
  tagName: string,
  children: ElementContent[] = [],
): ElementContent {
  return { type: "element", tagName, properties: {}, children };
}

describe("toDrawnNodes", () => {
  it("draws an element through its component, its tag, or itself", () => {
    expect(
      toDrawnNodes(
        [
          element("em"),
          element("h1"),
          element("p"),
          { type: "text", value: "t" },
        ],
        { em: Probe, h1: "h3" },
      ),
    ).toEqual([
      { kind: "component", component: Probe, attributes: {}, children: [] },
      { kind: "element", tagName: "h3", attributes: {}, children: [] },
      { kind: "element", tagName: "p", attributes: {}, children: [] },
      { kind: "text", value: "t" },
    ]);
  });

  it("leaves out whitespace-only text directly inside a table section", () => {
    const cell = element("td", [{ type: "text", value: " " }]);
    const [row] = toDrawnNodes(
      [element("tr", [{ type: "text", value: "\n" }, cell])],
      {},
    );

    expect(row).toMatchObject({ children: [cell] });
  });

  it("looks up only the map's own entries", () => {
    expect(toDrawnNodes([element("constructor")], {})).toEqual([
      { kind: "element", tagName: "constructor", attributes: {}, children: [] },
    ]);
  });
});
