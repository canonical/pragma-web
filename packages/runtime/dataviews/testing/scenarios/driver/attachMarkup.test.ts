// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";

describe("attachMarkup", () => {
  it("attaches a template to the element it is in, as its shadow root", () => {
    const page = attachMarkup(
      "<p>out</p><div><template><b>in</b></template></div>",
    );
    expect(page.isConnected).toBe(true);
    expect(page.innerHTML).toBe("<p>out</p><div></div>");
    expect(page.querySelector("div")?.shadowRoot?.innerHTML).toBe("<b>in</b>");
  });

  it("attaches a root inside another root", () => {
    const page = attachMarkup(
      "<div><template><p><template><b>in</b></template></p></template></div>",
    );
    const outer = page.querySelector("div")?.shadowRoot;
    expect(outer?.innerHTML).toBe("<p></p>");
    expect(outer?.querySelector("p")?.shadowRoot?.innerHTML).toBe("<b>in</b>");
  });
});
