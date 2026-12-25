import { html, LitElement } from "lit";
import { afterEach, describe, expect, it } from "vitest";
import settleElements from "./settleElements.js";

class RefusesElement extends LitElement {
  override render() {
    if (this.hasAttribute("refuses")) {
      throw new Error("no such field");
    }
    return html`drawn`;
  }
}
customElements.define("test-refuses", RefusesElement);

class NestingElement extends LitElement {
  override render() {
    return html`<test-refuses ?refuses=${this.title !== ""}></test-refuses>`;
  }
}
customElements.define("test-nesting", NestingElement);

describe("settleElements", () => {
  afterEach(() => document.body.replaceChildren());

  it("waits for an element drawn by another", async () => {
    document.body.innerHTML = "<div><test-nesting></test-nesting></div>";
    await settleElements(document.body);
    const nested = document
      .querySelector("test-nesting")
      ?.shadowRoot?.querySelector("test-refuses");
    expect(nested?.shadowRoot?.textContent).toBe("drawn");
  });

  it("hands over what an element threw as it drew", async () => {
    document.body.innerHTML = "<test-refuses refuses></test-refuses>";
    await expect(settleElements(document.body)).rejects.toThrow(
      "no such field",
    );
  });
});
