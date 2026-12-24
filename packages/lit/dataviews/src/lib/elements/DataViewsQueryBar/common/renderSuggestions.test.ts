import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderSuggestions from "./renderSuggestions.js";
import type { SuggestionsProps } from "./types.js";

const OPTIONS = [
  { id: "status", label: "status", hint: "choices" },
  { id: "pool", label: "pool", current: true, group: "more" },
];

const draw = (props: Partial<SuggestionsProps> = {}) => {
  const onSelect = vi.fn();
  const onHighlight = vi.fn();
  const popover = drawTemplate(
    renderSuggestions({
      isOpen: true,
      prefix: "input",
      label: "Filter machines",
      options: OPTIONS,
      highlighted: "status",
      onSelect,
      onHighlight,
      ...props,
    }),
  ).firstElementChild as HTMLElement;
  return {
    popover,
    onSelect,
    onHighlight,
    options: [...popover.querySelectorAll<HTMLElement>('[role="option"]')],
  };
};

describe("renderSuggestions", () => {
  it("draws a manual popover on the surface above, holding the named listbox of options", () => {
    const { popover, options } = draw({ footer: "Space adds another value" });
    const [status, pool] = options;

    expect(popover.getAttribute("popover")).toBe("manual");
    expect(popover.className).toBe("ds query-input-suggestions surface");
    expect(
      popover.querySelector('[role="listbox"]')?.getAttribute("aria-label"),
    ).toBe("Filter machines");
    expect(status?.getAttribute("aria-label")).toBe("status, choices");
    // An option's text is its label, then its hint, with no space around.
    expect(status?.textContent).toBe("statuschoices");
    expect(status?.getAttribute("aria-selected")).toBe("true");
    expect(pool?.getAttribute("aria-disabled")).toBe("true");
    expect(pool?.getAttribute("aria-current")).toBe("true");
    expect(pool?.hasAttribute("data-group-start")).toBe(true);
    expect(popover.querySelector(".footer")?.id).toBe("input-footer");
  });

  it("chooses and highlights what can be chosen, and keeps a press from taking focus", () => {
    const { popover, options, onSelect, onHighlight } = draw();
    const pressed = new MouseEvent("mousedown", {
      bubbles: true,
      cancelable: true,
    });

    options[0]?.click();
    options[1]?.click();
    options[1]?.dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
    options[0]?.dispatchEvent(pressed);
    popover
      .querySelector('[role="listbox"]')
      ?.dispatchEvent(new MouseEvent("mouseleave"));

    expect(onSelect.mock.calls).toEqual([["status"]]);
    expect(onHighlight.mock.calls).toEqual([[undefined], [undefined]]);
    expect(pressed.defaultPrevented).toBe(true);
  });

  it("shows a spinner while loading, and why there is nothing otherwise, both for the eye only", () => {
    const loading = draw({
      options: [],
      loading: true,
      emptyText: "None",
    }).popover;
    const empty = draw({ options: [], emptyText: "No field matches" }).popover;

    expect(loading.querySelector(".loading .ds.spinner")).not.toBeNull();
    expect(loading.querySelector(".empty")).toBeNull();
    expect(empty.querySelector(".empty")?.textContent).toBe("No field matches");
    expect(empty.querySelector(".empty")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
  });
});
