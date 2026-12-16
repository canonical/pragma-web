import { describe, expect, it } from "vitest";
import findFigure from "./findFigure.js";

const make = (markup: string): Element => {
  const holder = document.createElement("div");
  holder.innerHTML = markup;
  return holder.querySelector(".screen") as Element;
};

describe("findFigure", () => {
  it("finds the figure round the screen", () => {
    const screen = make(
      '<figure id="one"><div><div class="screen"></div></div></figure>',
    );
    expect(findFigure(screen).id).toBe("one");
  });
  it("takes what holds the screen for a figure of another shape", () => {
    const screen = make(
      '<section id="two"><div class="screen"></div></section>',
    );
    expect(findFigure(screen).id).toBe("two");
  });
  it("refuses a screen that nothing holds", () => {
    expect(() => findFigure(document.createElement("div"))).toThrow(
      "what holds the screen",
    );
  });
});
