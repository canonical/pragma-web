import { html, type ReactiveElement, render } from "lit";
import { describe, expect, it } from "vitest";
import renderTooltip from "./renderTooltip.js";
import TooltipController from "./TooltipController.js";

describe("renderTooltip", () => {
  it("draws the target in its area and the message apart, as the design system's markup", () => {
    const container = document.createElement("div");
    const { area, message } = renderTooltip(
      // A host that only takes the controller: nothing is drawn through it.
      new TooltipController({
        addController: () => undefined,
      } as unknown as ReactiveElement),
      {
        id: "hint",
        message: "Deselect",
        target: html`<button type="button" aria-describedby="hint">x</button>`,
      },
    );

    render(html`<p>${area}</p>${message}`, container);

    // The button is described, not what stands around it, which has no role.
    const target = container.querySelector("p > .ds.tooltip-area > .target");
    expect(target?.hasAttribute("aria-describedby")).toBe(false);
    expect(
      target?.querySelector(":scope > button[aria-describedby='hint']"),
    ).not.toBeNull();
    const tooltip = container.querySelector(":scope > [role='tooltip']");
    expect(tooltip?.className).toBe("ds tooltip contrasted");
    expect(tooltip?.querySelector(".content > .text")?.textContent).toBe(
      "Deselect",
    );
    expect(tooltip?.hasAttribute("style")).toBe(false);
  });
});
