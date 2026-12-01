import { describe, expect, it } from "vitest";
import mirrorStates from "./mirrorStates.js";

describe("mirrorStates", () => {
  it("writes a twin of each rule that depends on a state, matching the player's mark instead", () => {
    expect(
      mirrorStates([
        ".row:hover { background: silver; }",
        ".row { color: black; }",
        "button:active { top: 1px; }",
      ]),
    ).toBe(
      ".row[data-mo-hover] { background: silver; }\nbutton[data-mo-active] { top: 1px; }",
    );
  });
  it("tells the kinds of focus apart", () => {
    expect(
      mirrorStates([
        "input:focus { outline: 0; }",
        "input:focus-visible { outline: 2px solid; }",
        ".field:focus-within { border-color: blue; }",
      ]),
    ).toBe(
      "input[data-mo-focus] { outline: 0; }\ninput[data-mo-focus-visible] { outline: 2px solid; }\n.field[data-mo-focus-within] { border-color: blue; }",
    );
  });
  it("keeps what wraps a rule, and mirrors every state the rule names", () => {
    expect(
      mirrorStates([
        "@media (hover: hover) { a:hover, a:focus { color: red; } a:not(:hover) { color: blue; } }",
      ]),
    ).toBe(
      "@media (hover: hover) { a[data-mo-hover], a[data-mo-focus] { color: red; } a:not([data-mo-hover]) { color: blue; } }",
    );
  });
  it("mirrors a rule for a link that was followed", () => {
    expect(mirrorStates(["a:visited { color: purple; }"])).toBe(
      "a[data-mo-visited] { color: purple; }",
    );
  });
  it("leaves alone a name that only starts like a state", () => {
    expect(mirrorStates([".a:hover-ish { top: 0; }"])).toBe("");
  });
  it("is empty when no rule depends on a state", () => {
    expect(mirrorStates([".row { color: black; }"])).toBe("");
    expect(mirrorStates([])).toBe("");
  });
});
