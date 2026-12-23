// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import isDrawn from "./isDrawn.js";

describe("isDrawn", () => {
  it("holds for all but the content of a closed disclosure", () => {
    const page = attachMarkup(
      "<details><summary>More</summary><b>x</b></details>",
    );
    const details = page.querySelector("details") as HTMLDetailsElement;
    const [summary, content] = Array.from(details.children) as [
      Element,
      Element,
    ];
    expect([summary, content].map(isDrawn)).toEqual([true, false]);
    details.open = true;
    expect(isDrawn(content)).toBe(true);
  });

  it("holds for a host's child only where a slot takes it", () => {
    const page = attachMarkup(
      '<div><b>taken</b><i slot="end">left</i><template><slot></slot></template></div>',
    );
    const [taken, left] = ["b", "i"].map((name) => page.querySelector(name));
    if (!taken || !left) throw new Error("expected two children");
    expect([taken, left].map(isDrawn)).toEqual([true, false]);
  });

  it("holds for a slot's fallback only while the slot is given nothing", () => {
    const readFallback = (given: string): boolean => {
      const host = attachMarkup(
        `<div>${given}<template><slot><b></b></slot></template></div>`,
      ).firstElementChild;
      const fallback = host?.shadowRoot?.querySelector("b");
      if (!fallback) throw new Error("expected a fallback");
      return isDrawn(fallback);
    };
    expect(["", "<i></i>"].map(readFallback)).toEqual([true, false]);
  });

  it("does not hold inside a hidden host, nor in a hidden place of a host's", () => {
    const page = attachMarkup(
      "<div hidden><template><b></b></template></div><p><i></i><template><u hidden><slot></slot></u></template></p>",
    );
    const inside = page.querySelector("div")?.shadowRoot?.querySelector("b");
    const given = page.querySelector("i");
    if (!inside || !given) throw new Error("expected two elements");
    expect([inside, given].map(isDrawn)).toEqual([false, false]);
  });
});
