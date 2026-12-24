import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderSummaryButton from "./renderSummaryButton.js";

const draw = (applied: number) => {
  const onClick = vi.fn();
  const button = drawTemplate(
    renderSummaryButton({
      sheetId: "sheet",
      applied,
      label: "Filters",
      appliedLabel: `${applied} applied`,
      onClick,
    }),
  ).querySelector("button");
  if (button === null) throw new Error("expected the button");
  return { button, onClick };
};

describe("renderSummaryButton", () => {
  it("is an invoker that shows the sheet's dialog modally, before scripts too", () => {
    const { button, onClick } = draw(0);

    button.click();

    expect(button.className).toBe(
      "ds button secondary ds data-views-query-bar-summary-button summary",
    );
    expect(button.getAttribute("commandfor")).toBe("sheet");
    expect(button.getAttribute("command")).toBe("show-modal");
    expect(button.textContent?.trim()).toBe("Filters");
    expect(button.querySelector(".ds.badge")).toBeNull();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("carries the count in its name, in one hidden span, beside a badge", () => {
    const { button } = draw(2);

    expect(button.querySelector(".assistive")?.textContent).toBe(
      "Filters, 2 applied",
    );
    expect(button.querySelector('[aria-hidden="true"]')?.textContent).toBe(
      "Filters",
    );
    expect(button.querySelector(".ds.badge")?.textContent?.trim()).toBe("2");
  });
});
