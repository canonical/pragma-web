import { html, LitElement } from "lit";
import { describe, expect, it, vi } from "vitest";
import { drawPage, flushUpdates } from "../../../../testing/index.js";
import FocusWatchController from "./FocusWatchController.js";

const told = { arrive: vi.fn(), leave: vi.fn() };

class Watched extends LitElement {
  shown = true;

  readonly watch = new FocusWatchController(
    this,
    () => this.renderRoot.querySelector(".part"),
    told,
    { atOnce: true },
  );

  override performUpdate(): void {
    super.performUpdate();
  }

  protected override render() {
    return this.shown
      ? html`<div class="part"><button data-control="one">One</button></div>`
      : html``;
  }
}
customElements.define("test-watched-focus", Watched);

describe("FocusWatchController", () => {
  it("tells where focus is in the part while it is drawn, and nothing once it is gone", () => {
    const page = drawPage(html`<test-watched-focus></test-watched-focus>`);
    const host = page.querySelector<Watched>("test-watched-focus");
    const button = host?.shadowRoot?.querySelector("button");
    if (host == null || button == null) throw new Error("expected the part");

    button.focus();
    expect(told.arrive).toHaveBeenCalledExactlyOnceWith("one");

    host.shown = false;
    host.requestUpdate();
    flushUpdates(page);
    button.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));

    expect(told.arrive).toHaveBeenCalledTimes(1);
  });
});
