import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderMessageLine from "./renderMessageLine.js";

describe("renderMessageLine", () => {
  it("draws nothing without a message", () => {
    expect(drawTemplate(renderMessageLine([])).children).toHaveLength(0);
  });

  it("draws each message with its severity, and its action as a link before scripts and a button after", () => {
    const onAction = vi.fn();
    const line = drawTemplate(
      renderMessageLine([
        { id: "a", severity: "error", text: "Not a date." },
        {
          id: "b",
          severity: "warning",
          text: "Two sets.",
          action: { label: "Merge", href: "/m" },
        },
        {
          id: "c",
          severity: "warning",
          text: "Two more.",
          action: { label: "Merge", onAction },
        },
      ]),
    ).firstElementChild;
    const [, link, button] = line?.querySelectorAll(".message") ?? [];
    const pressed = new MouseEvent("mousedown", {
      bubbles: true,
      cancelable: true,
    });

    button?.querySelector("button")?.dispatchEvent(pressed);
    button?.querySelector("button")?.click();

    expect(line?.className).toBe(
      "ds data-views-query-bar-message-line messages",
    );
    expect(line?.querySelector(".message")?.getAttribute("data-severity")).toBe(
      "error",
    );
    // A message's text starts with its first word, and its action follows.
    expect(line?.textContent).toBe("Not a date.Two sets.MergeTwo more.Merge");
    expect(link?.querySelector("a.action")?.getAttribute("href")).toBe("/m");
    expect(button?.querySelector("button")?.className).toBe(
      "ds button tertiary action",
    );
    // A press takes no focus, so the field keeps its layout.
    expect(pressed.defaultPrevented).toBe(true);
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
