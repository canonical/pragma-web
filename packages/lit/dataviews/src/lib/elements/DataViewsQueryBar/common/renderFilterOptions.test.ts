import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderFilterOptions from "./renderFilterOptions.js";

const draw = (
  props: Partial<Parameters<typeof renderFilterOptions>[0]> = {},
) => {
  const onSelect = vi.fn();
  const group = drawTemplate(
    renderFilterOptions({
      id: "quick-status",
      label: "Status",
      scripted: true,
      options: [
        { value: "all", label: "All", current: true, onSelect },
        { value: "failed", label: "Failed", count: "3", onSelect },
        {
          value: "ready",
          label: "Ready",
          excludedLabel: "not Ready",
          onSelect,
        },
      ],
      ...props,
    }),
  ).firstElementChild as HTMLElement;
  return {
    group,
    onSelect,
    words: [...group.querySelectorAll<HTMLElement>(".word")],
  };
};

describe("renderFilterOptions", () => {
  it("draws a group named by its label, its words as buttons in a list, the one that applies current", () => {
    const { group, words, onSelect } = draw();

    words[1]?.click();

    expect(group.className).toBe("ds filter-options");
    expect(group.getAttribute("role")).toBe("group");
    expect(
      group
        .querySelector(`#${group.getAttribute("aria-labelledby")}`)
        ?.textContent?.trim(),
    ).toBe("Status");
    expect(group.querySelector("ul.options")?.getAttribute("role")).toBe(
      "list",
    );
    expect(words.map(({ localName }) => localName)).toEqual(
      Array(3).fill("button"),
    );
    expect(words[0]?.getAttribute("aria-current")).toBe("true");
    expect(words[1]?.querySelector(".count")?.textContent).toBe(", 3");
    expect(words[2]?.className).toBe("word excluded");
    expect(words[2]?.querySelector(".ds.assistive-text")?.textContent).toBe(
      "not Ready",
    );
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("draws toggles where several words can apply, and says what applies beside the name", () => {
    const { group, words } = draw({
      multiple: true,
      appliedLabel: "any of 1",
      condition: "inclusion",
    });

    expect(words.map((word) => word.getAttribute("aria-pressed"))).toEqual([
      "true",
      "false",
      "false",
    ]);
    expect(group.querySelector(".label .ds.assistive-text")?.textContent).toBe(
      "Status, any of 1",
    );
    expect(group.querySelector(".label > .mark")).not.toBeNull();
  });

  it("draws a link where a word leads somewhere, which a plain click chooses in place, and text where nothing runs it", () => {
    const onSelect = vi.fn();
    const { words } = draw({
      scripted: false,
      options: [
        { value: "all", label: "All", href: "/machines", onSelect },
        { value: "failed", label: "Failed", current: true },
      ],
    });
    const click = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      button: 0,
    });

    words[0]?.dispatchEvent(click);

    expect(words[0]?.localName).toBe("a");
    expect(words[0]?.getAttribute("href")).toBe("/machines");
    expect(click.defaultPrevented).toBe(true);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(words[1]?.localName).toBe("span");
    expect(words[1]?.getAttribute("aria-current")).toBe("true");
  });
});
