import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import { cardText, text } from "../../test.fixtures.svelte";
import Component from "./Content.svelte";

describe("Card.Content SSR", () => {
  it("doesn't throw", () => {
    expect(() => {
      render(Component, { props: { children: text } });
    }).not.toThrow();
  });

  it("renders its children in a div with the card-content class", () => {
    const page = render(Component, { props: { children: text } });
    const element = page.container.querySelector("div");
    expect(element?.getAttribute("class")).toBe("ds card-content");
    expect(element?.textContent).toBe(cardText);
  });

  it("applies className and native attributes", () => {
    const page = render(Component, {
      props: { children: text, class: "test-class", id: "section" },
    });
    const element = page.container.querySelector("div");
    expect(element?.getAttribute("class")).toBe("ds card-content test-class");
    expect(element?.getAttribute("id")).toBe("section");
  });
});
