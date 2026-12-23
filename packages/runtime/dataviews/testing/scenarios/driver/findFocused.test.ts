// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import findFocused from "./findFocused.js";

describe("findFocused", () => {
  it("finds the focused element inside the shadow roots holding it", () => {
    expect(findFocused()).toBe(document.body);
    const host = attachMarkup(
      "<div><template><button></button></template></div>",
    ).firstElementChild;
    const button = host?.shadowRoot?.querySelector("button");
    button?.focus();
    expect(document.activeElement).toBe(host);
    expect(findFocused()).toBe(button);
  });

  it("finds the page once what had the focus is disabled or hidden", () => {
    const [first, second] = attachMarkup(
      "<button></button><button></button>",
    ).querySelectorAll("button");
    if (!first || !second) throw new Error("expected two buttons");
    first.focus();
    first.disabled = true;
    expect(findFocused()).toBe(document.body);
    second.focus();
    expect(findFocused()).toBe(second);
    second.hidden = true;
    expect(findFocused()).toBe(document.body);
  });
});
