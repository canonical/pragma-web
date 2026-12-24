import { installPopoverStandIn } from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderFilterButton from "./renderFilterButton.js";

const draw = (
  props: Partial<Parameters<typeof renderFilterButton>[0]> = {},
) => {
  const container = drawTemplate(
    renderFilterButton({
      id: "quick-status",
      label: "Status",
      content: html`<input class="first" /><button class="second">Go</button>`,
      scripted: true,
      ...props,
    }),
  );
  const button =
    container.querySelector<HTMLButtonElement>(".ds.filter-button");
  const panel = container.querySelector<HTMLElement>(".ds.filter-button-panel");
  if (button === null || panel === null) throw new Error("expected both");
  return { container, button, panel };
};

describe("renderFilterButton", () => {
  it("draws a tertiary button that opens the popover after it, tethered to it, a dialog it names", () => {
    const { button, panel } = draw({ panelControl: "status:panel" });

    expect(button.className).toBe("ds button tertiary ds filter-button");
    expect(button.getAttribute("popovertarget")).toBe(panel.id);
    expect(button.nextElementSibling).toBe(panel);
    expect(button.getAttribute("aria-haspopup")).toBe("dialog");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(panel.getAttribute("popover")).toBe("auto");
    expect(panel.className).toBe("ds filter-button-panel surface");
    expect(panel.getAttribute("role")).toBe("dialog");
    expect(panel.getAttribute("aria-labelledby")).toBe(button.id);
    expect(panel.dataset.control).toBe("status:panel");
    expect(panel.getAttribute("style")).toContain(
      button.getAttribute("style")?.replace("anchor-name: ", "") ?? "none",
    );
  });

  it("says nothing of a dialog before scripts run, when the platform alone opens it", () => {
    const { button, panel } = draw({ scripted: false });
    expect(draw({ disabled: true }).button.disabled).toBe(true);

    for (const name of ["aria-haspopup", "aria-expanded", "aria-controls"]) {
      expect(button.hasAttribute(name)).toBe(false);
    }
    expect(panel.hasAttribute("role")).toBe(false);
  });

  it("carries how many values apply in its name, with the mark of their condition and a badge", () => {
    const { button } = draw({
      applied: 2,
      appliedLabel: "none of 2",
      condition: "exclusion",
      isOpen: true,
    });

    expect(button.querySelector(".ds.assistive-text")?.textContent).toBe(
      "Status, none of 2",
    );
    expect(
      button.querySelector('.mark[data-condition="exclusion"]'),
    ).not.toBeNull();
    expect(button.querySelector(".ds.badge")?.textContent?.trim()).toBe("2");
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(() => draw({ applied: 1 })).toThrow("applied count in words");
  });

  it("moves focus to the panel's first control as it opens, and back to the button as it closes with focus inside", async () => {
    const uninstall = installPopoverStandIn();
    const onToggle = vi.fn();
    const { container, button, panel } = draw({ onToggle });
    document.body.append(container);

    panel.showPopover();
    await Promise.resolve();
    expect(document.activeElement).toBe(panel.querySelector(".first"));

    panel.hidePopover();
    await Promise.resolve();
    expect(document.activeElement).toBe(button);
    expect(onToggle.mock.calls).toEqual([[true], [false]]);
    container.remove();
    uninstall();
  });
});
