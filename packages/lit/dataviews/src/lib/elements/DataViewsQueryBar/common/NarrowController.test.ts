import { installResizeObserverStandIn } from "@canonical/dataviews-core/testing";
import { html, LitElement } from "lit";
import { describe, expect, it, vi } from "vitest";
import { drawPage } from "../../../../../testing/index.js";
import NarrowController from "./NarrowController.js";

const told = { onNarrow: vi.fn(), onWide: vi.fn() };

class Narrowing extends LitElement {
  constructor() {
    super();
    new NarrowController(this, {
      entry: () => this.renderRoot.querySelector<HTMLElement>(".entry"),
      ...told,
    });
  }

  override performUpdate(): void {
    super.performUpdate();
  }

  protected override render() {
    return html`<div class="ds data-views-query-bar"
      ><ul class="ds query-chips"><li><button class="chip"></button></li></ul
      ><input class="entry" /><button class="summary"></button
    ></div>`;
  }
}
customElements.define("test-narrowing-bar", Narrowing);

describe("NarrowController", () => {
  it("tells of the narrow form below its width and of the wide one after it, and moves the focus a hidden area had to the entry", () => {
    const observer = installResizeObserverStandIn();
    const page = drawPage(html`<test-narrowing-bar></test-narrowing-bar>`);
    const host = page.querySelector<Narrowing>("test-narrowing-bar");
    const root = host?.shadowRoot;
    if (host == null || root == null) throw new Error("expected the bar");
    root.querySelector<HTMLElement>(".chip")?.focus();

    observer.resize(host, 900);
    expect(told.onNarrow).not.toHaveBeenCalled();
    expect(told.onWide).not.toHaveBeenCalled();

    observer.resize(host, 320);
    expect(told.onNarrow).toHaveBeenCalledTimes(1);
    expect(root.activeElement).toBe(root.querySelector(".entry"));

    root.querySelector<HTMLElement>(".summary")?.focus();
    observer.resize(host, 900);
    expect(told.onWide).toHaveBeenCalledTimes(1);
    expect(root.activeElement).toBe(root.querySelector(".entry"));
    observer.uninstall();
  });
});
