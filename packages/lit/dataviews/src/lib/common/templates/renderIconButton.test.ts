import { describe, expect, it, vi } from "vitest";
import { drawPage } from "../../../../testing/index.js";
import renderIconButton from "./renderIconButton.js";

describe("renderIconButton", () => {
  it("draws the design system's tertiary button with one icon and its name", () => {
    const button = drawPage(
      renderIconButton({ icon: "chevron-right", label: "Next page" }),
    ).querySelector("button");

    expect(button?.className).toBe("ds button tertiary ds icon-button");
    expect(button?.getAttribute("aria-label")).toBe("Next page");
    expect(button?.type).toBe("button");
    expect(button?.querySelector(".icon > svg.ds.icon")).not.toBeNull();
  });

  it("tells a press, and none while it is disabled", () => {
    const onClick = vi.fn();
    const draw = (disabled: boolean) =>
      drawPage(
        renderIconButton({ icon: "x", label: "Go", disabled, onClick }),
      ).querySelector("button");

    draw(true)?.click();
    expect(onClick).not.toHaveBeenCalled();

    draw(false)?.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
