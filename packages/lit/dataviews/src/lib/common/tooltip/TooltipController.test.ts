import { html, LitElement } from "lit";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { drawPage, flushUpdates } from "../../../../testing/index.js";
import renderTooltip from "./renderTooltip.js";
import TooltipController from "./TooltipController.js";

class WithTooltip extends LitElement {
  readonly tooltips = new TooltipController(this);

  override performUpdate(): void {
    super.performUpdate();
  }

  protected override render() {
    const { area, message } = renderTooltip(this.tooltips, {
      id: "hint",
      message: "Deselect 2 machines",
      target: html`<button type="button" aria-describedby="hint">x</button>`,
    });
    return html`${area}${message}`;
  }
}
customElements.define("test-with-tooltip", WithTooltip);

const pointer = (type: string, pointerType = "mouse"): Event =>
  Object.assign(new Event(type), { pointerType });

describe("TooltipController", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const draw = () => {
    const page = drawPage(html`<test-with-tooltip></test-with-tooltip>`);
    const root =
      page.querySelector<WithTooltip>("test-with-tooltip")?.shadowRoot;
    const area = root?.querySelector<HTMLElement>(".ds.tooltip-area");
    const tooltip = root?.querySelector<HTMLElement>('[role="tooltip"]');
    if (area == null || tooltip == null) throw new Error("expected a tooltip");
    const rest = () => {
      vi.advanceTimersByTime(400);
      flushUpdates(page);
    };
    return { page, area, tooltip, rest };
  };

  it("describes its target, and stays hidden until the pointer has rested on it", () => {
    const { area, tooltip, rest } = draw();
    expect(area.querySelector("button")?.getAttribute("aria-describedby")).toBe(
      tooltip.id,
    );
    expect(tooltip.getAttribute("aria-hidden")).toBe("true");

    area.dispatchEvent(pointer("pointerenter"));
    expect(tooltip.getAttribute("aria-hidden")).toBe("true");
    rest();

    expect(tooltip.getAttribute("aria-hidden")).toBe("false");
    expect(tooltip.className).toMatch(/^ds tooltip contrasted (top|bottom)$/);
    expect(tooltip.textContent).toBe("Deselect 2 machines");
  });

  it("opens by the keyboard's focus, closes as it leaves, and at once by Escape", () => {
    const { page, area, tooltip, rest } = draw();
    area.querySelector("button")?.focus();
    rest();
    expect(tooltip.getAttribute("aria-hidden")).toBe("false");

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    flushUpdates(page);
    expect(tooltip.getAttribute("aria-hidden")).toBe("true");

    area.querySelector("button")?.blur();
    area.querySelector("button")?.focus();
    rest();
    area.querySelector("button")?.blur();
    rest();
    expect(tooltip.getAttribute("aria-hidden")).toBe("true");
  });

  it("never opens by touch, nor by the focus a tap brings", () => {
    const { area, tooltip, rest } = draw();

    area.dispatchEvent(pointer("pointerenter", "touch"));
    area.dispatchEvent(pointer("pointerdown", "touch"));
    area.querySelector("button")?.focus();
    rest();

    expect(tooltip.getAttribute("aria-hidden")).toBe("true");
  });
});
