// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import installStateRules from "./installStateRules.js";

const made = (): HTMLStyleElement[] =>
  Array.from(
    document.querySelectorAll<HTMLStyleElement>("style[data-mo-states]"),
  );

beforeEach(() => {
  document.head.innerHTML =
    "<style>.row:hover { color: red; } .row { color: black; }</style>";
});

describe("installStateRules", () => {
  it("gives the page a twin of each of its rules for a state", () => {
    installStateRules(document);
    expect(made()).toHaveLength(1);
    expect(made().at(0)?.textContent).toContain(".row[data-mo-hover]");
    expect(made().at(0)?.textContent).not.toContain(".row { color: black");
  });
  it("writes the same element afresh when asked again, and follows the page's rules as they are then", () => {
    installStateRules(document);
    const first = made().at(0)?.textContent;
    installStateRules(document);
    expect(made()).toHaveLength(1);
    expect(made().at(0)?.textContent).toBe(first);
    const more = document.createElement("style");
    more.textContent = "a:focus { color: blue; }";
    document.head.appendChild(more);
    installStateRules(document);
    expect(made().at(0)?.textContent).toContain("a[data-mo-focus]");
  });
  it("adds an empty stylesheet to a page with no rule for a state", () => {
    document.head.innerHTML = "<style>.row { color: black; }</style>";
    installStateRules(document);
    expect(made().at(0)?.textContent).toBe("");
  });
});
