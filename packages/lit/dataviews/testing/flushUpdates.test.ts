import { html, LitElement } from "lit";
import { describe, expect, it } from "vitest";
import flushUpdates from "./flushUpdates.js";

class Outer extends LitElement {
  override performUpdate(): void {
    super.performUpdate();
  }

  protected override render() {
    return html`<test-flush-inner></test-flush-inner>`;
  }
}

class Inner extends Outer {
  protected override render() {
    return html`drawn`;
  }
}

class Looping extends Outer {
  looping = true;

  protected override updated(): void {
    if (this.looping) {
      this.requestUpdate();
    }
  }
}

customElements.define("test-flush-outer", Outer);
customElements.define("test-flush-inner", Inner);
customElements.define("test-flush-looping", Looping);

describe("flushUpdates", () => {
  it("draws every element that waits, the nested ones too, before it returns", () => {
    const outer = document.createElement("test-flush-outer");
    document.body.append(outer);

    flushUpdates(document.body);

    expect(
      outer.shadowRoot?.querySelector("test-flush-inner")?.shadowRoot
        ?.textContent,
    ).toBe("drawn");
    outer.remove();
  });

  it("throws over a page that never stops drawing", () => {
    const looping = new Looping();
    document.body.append(looping);

    expect(() => flushUpdates(document.body)).toThrow(
      "the page never stops drawing",
    );
    looping.looping = false;
    looping.remove();
  });
});
