// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import isReachable from "./isReachable.js";

/** Whether Tab can reach the target the markup holds, within its part. */
const read = (markup: string): boolean => {
  const part = document.createElement("div");
  part.innerHTML = markup;
  const target = part.querySelector("#target");
  if (target === null) throw new Error("the markup holds a target");
  return isReachable(target, part);
};

describe("isReachable", () => {
  it.each([
    "<button id='target'>Sort</button>",
    "<details open><p><button id='target'>Sort</button></p></details>",
    "<details><summary id='target'>More</summary></details>",
  ])("reaches %s", (markup) => {
    expect(read(markup)).toBe(true);
  });

  it.each([
    "<div inert><button id='target'>Sort</button></div>",
    "<button id='target' inert>Sort</button>",
    "<div hidden><button id='target'>Sort</button></div>",
    "<details><p><button id='target'>Sort</button></p></details>",
  ])("does not reach %s", (markup) => {
    expect(read(markup)).toBe(false);
  });

  it("does not reach what a host draws no slot for", () => {
    const part = document.createElement("div");
    part.innerHTML = "<div><button>Sort</button></div>";
    const button = part.querySelector("button");
    if (button === null) throw new Error("the part holds a button");
    expect(isReachable(button, part)).toBe(true);
    button.parentElement?.attachShadow({ mode: "open" });
    expect(isReachable(button, part)).toBe(false);
  });
});
