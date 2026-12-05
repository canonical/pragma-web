import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import { contentText, text } from "../../test.fixtures.svelte";
import Component from "./Content.svelte";

describe("Tile.Content SSR", () => {
  it("doesn't throw", () => {
    expect(() => {
      render(Component, { props: { children: text } });
    }).not.toThrow();
  });

  it("renders its children in a div with the tile-content class", () => {
    const page = render(Component, { props: { children: text } });
    const element = page.container.querySelector("div");
    expect(element?.getAttribute("class")).toBe("ds tile-content");
    expect(element?.textContent).toBe(contentText);
  });

  it("applies className and native attributes", () => {
    const page = render(Component, {
      props: { children: text, class: "test-class", id: "section" },
    });
    const element = page.container.querySelector("div");
    expect(element?.getAttribute("class")).toBe("ds tile-content test-class");
    expect(element?.getAttribute("id")).toBe("section");
  });
});
