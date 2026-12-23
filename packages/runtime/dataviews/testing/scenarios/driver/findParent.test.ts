// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import findParent from "./findParent.js";

describe("findParent", () => {
  it("goes out of a shadow root into its host, and ends at the document", () => {
    const host = attachMarkup("<div><template><b></b></template></div>")
      .firstElementChild as HTMLElement;
    const inner = host.shadowRoot?.firstElementChild as HTMLElement;
    expect(findParent(inner)).toBe(host);
    expect(findParent(host)).toBe(host.parentElement);
    expect(findParent(document.documentElement)).toBeNull();
  });

  it("goes into the slot an element was given to", () => {
    const host = attachMarkup(
      "<div><b></b><template><slot></slot></template></div>",
    ).firstElementChild as HTMLElement;
    const given = host.firstElementChild as HTMLElement;
    expect(findParent(given)).toBe(host.shadowRoot?.firstElementChild);
  });
});
