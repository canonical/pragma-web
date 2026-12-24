import { html, LitElement } from "lit";
import { describe, expect, it, vi } from "vitest";
import { drawPage, flushUpdates } from "../../../../../testing/index.js";
import ChipLayoutController from "./ChipLayoutController.js";

class Laid extends LitElement {
  readonly layout = new ChipLayoutController(this);

  override performUpdate(): void {
    super.performUpdate();
  }

  protected override render() {
    return html`<div class="ds query-input"
      ><div class="content"
        ><ul role="list"><li>one</li><li>two</li><li>three</li></ul></div
      >${this.layout.hiddenCount}</div
    >`;
  }
}
customElements.define("test-laid-chips", Laid);

const box = (left: number, right: number, top = 0) =>
  ({ left, right, top, bottom: top + 20 }) as DOMRect;

describe("ChipLayoutController", () => {
  it("counts the chips past the list's edge or on a later row, and marks each", () => {
    const page = drawPage(html`<test-laid-chips></test-laid-chips>`);
    const host = page.querySelector<Laid>("test-laid-chips");
    const list = host?.shadowRoot?.querySelector("ul");
    if (host == null || list == null) throw new Error("expected the list");
    expect(host.layout.hiddenCount).toBe(0);

    vi.spyOn(list, "getBoundingClientRect").mockReturnValue(box(0, 100));
    [box(0, 60), box(60, 120), box(0, 60, 24)].forEach((place, at) => {
      vi.spyOn(
        list.children[at] as Element,
        "getBoundingClientRect",
      ).mockReturnValue(place);
    });
    host.layout.measure();
    flushUpdates(page);

    expect(host.layout.hiddenCount).toBe(2);
    expect(
      [...list.children].map((item) => item.hasAttribute("data-clipped")),
    ).toEqual([false, true, true]);
  });
});
