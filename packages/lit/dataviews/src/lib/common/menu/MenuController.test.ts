import { html, LitElement } from "lit";
import { describe, expect, it } from "vitest";
import { drawPage, flushUpdates } from "../../../../testing/index.js";
import MenuController from "./MenuController.js";

class WithMenus extends LitElement {
  readonly menus = new MenuController(this);

  override performUpdate(): void {
    super.performUpdate();
  }

  protected override render() {
    return html`${["a", "b"].map(
      (key) =>
        html`<div
          role="menuitem"
          tabindex=${this.menus.active === key ? "0" : "-1"}
          >${key}</div
        >`,
    )}`;
  }
}
customElements.define("test-with-menus", WithMenus);

describe("MenuController", () => {
  it("holds which menu is open and which of its items is the tab stop", () => {
    const page = drawPage(html`<test-with-menus></test-with-menus>`);
    const host = page.querySelector<WithMenus>("test-with-menus");

    host?.menus.set("columns", "a");
    flushUpdates(page);

    expect(host?.menus.open).toBe("columns");
    expect(host?.shadowRoot?.querySelector('[tabindex="0"]')?.textContent).toBe(
      "a",
    );
  });

  it("moves the focus to the item that becomes the tab stop, once it is drawn", () => {
    const page = drawPage(html`<test-with-menus></test-with-menus>`);
    const host = page.querySelector<WithMenus>("test-with-menus");
    host?.menus.set("columns", "a");
    flushUpdates(page);

    host?.menus.activate("b");
    flushUpdates(page);

    expect(host?.shadowRoot?.activeElement?.textContent).toBe("b");
  });
});
