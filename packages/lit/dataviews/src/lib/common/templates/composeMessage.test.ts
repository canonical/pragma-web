import { html, render } from "lit";
import { describe, expect, it } from "vitest";
import composeMessage from "./composeMessage.js";

describe("composeMessage", () => {
  it("is plain text where every name is text", () => {
    expect(composeMessage((place) => `Hide ${place("Host")}`)).toBe(
      "Hide Host",
    );
  });

  it("puts a drawn name where the words place it", () => {
    const container = document.createElement("div");

    render(
      composeMessage((place) => `Hide ${place(html`<b>Host</b>`)} now`),
      container,
    );

    expect(container.textContent).toBe("Hide Host now");
    expect(container.querySelector("b")?.textContent).toBe("Host");
  });
});
