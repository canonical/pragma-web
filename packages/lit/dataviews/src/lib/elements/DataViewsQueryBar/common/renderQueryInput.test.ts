import { html } from "lit";
import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderQueryInput from "./renderQueryInput.js";
import type { QueryInputProps } from "./types.js";

const draw = (props: Partial<QueryInputProps> = {}) => {
  const onInput = vi.fn();
  const root = drawTemplate(
    renderQueryInput({
      label: "Filter machines",
      value: "",
      options: [],
      scripted: true,
      onInput,
      ...props,
    }),
  ).firstElementChild as HTMLElement;
  const entry = root.querySelector<HTMLInputElement>(".ds.query-input-entry");
  if (entry === null) throw new Error("expected the entry");
  return { root, entry, onInput };
};

describe("renderQueryInput", () => {
  it("is a plain search input before scripts run, which waits for them without a name", () => {
    const { root, entry } = draw({ scripted: false, placeholder: "Search" });
    const named = draw({ scripted: false, name: "q", value: "birch" }).entry;

    expect(root.className).toBe("ds query-input");
    expect(entry.type).toBe("search");
    expect(entry.disabled).toBe(true);
    expect(entry.placeholder).toBe("Search");
    expect(root.querySelector(".content")?.hasAttribute("role")).toBe(false);
    expect(root.querySelector(".ds.query-input-suggestions")).toBeNull();
    expect([named.disabled, named.name, named.value]).toEqual([
      false,
      "q",
      "birch",
    ]);
  });

  it("is the toolbar's entry once scripts run: a combobox that controls the suggestions while they show", () => {
    const { root, entry, onInput } = draw({
      description: "Arrow keys move between filters.",
      open: true,
      options: [{ id: "status", label: "status" }],
      highlighted: "status",
    });
    const toolbar = root.querySelector('[role="toolbar"]');

    entry.value = "st";
    entry.dispatchEvent(new Event("input"));

    expect(toolbar?.getAttribute("aria-label")).toBe("Filter machines");
    expect(
      root.querySelector(`#${toolbar?.getAttribute("aria-describedby")}`)
        ?.textContent,
    ).toBe("Arrow keys move between filters.");
    expect(entry.type).toBe("text");
    expect(entry.dataset.control).toBe("entry");
    expect(entry.getAttribute("tabindex")).toBe("0");
    expect(entry.getAttribute("role")).toBe("combobox");
    expect(entry.getAttribute("aria-expanded")).toBe("true");
    expect(entry.getAttribute("aria-controls")).toBe(
      root.querySelector('[role="listbox"]')?.id,
    );
    expect(entry.getAttribute("aria-activedescendant")).toBe(
      root.querySelector('[aria-selected="true"]')?.id,
    );
    expect(onInput).toHaveBeenCalledExactlyOnceWith("st");
  });

  it("gives the tab stop to a chip that holds it, shows no placeholder beside chips, and counts those its line hides", () => {
    const { root, entry } = draw({
      chips: html`<ul class="ds query-chips"></ul>`,
      placeholder: "Search",
      tabStop: "c:value",
      open: true,
      hiddenCount: 2,
      hiddenLabel: (count) => `+${count}`,
    });

    expect(entry.getAttribute("tabindex")).toBe("-1");
    expect(entry.getAttribute("aria-expanded")).toBe("false");
    expect(entry.hasAttribute("placeholder")).toBe(false);
    expect(root.querySelector(".content > .ds.query-chips + input")).toBe(
      entry,
    );
    expect(root.hasAttribute("data-overflowing")).toBe(true);
    expect(root.querySelector(".hidden-count")?.textContent).toBe("+2");
  });

  it("clears by a link before scripts run, by a button after, and tells the status of its list", () => {
    const onClear = vi.fn();
    const clear = { label: "Clear filters and search", onClear };
    const link = draw({
      scripted: false,
      clear: { ...clear, href: "/machines" },
    }).root.querySelector(".clear");
    const { root } = draw({
      clear,
      open: true,
      loading: true,
      loadingLabel: "Loading values",
    });

    root.querySelector<HTMLElement>(".clear")?.click();

    expect(link?.localName).toBe("a");
    expect(link?.className).toBe("ds button tertiary clear");
    expect(link?.getAttribute("href")).toBe("/machines");
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(root.querySelector('[role="status"]')?.textContent).toBe(
      "Loading values",
    );
    expect(
      draw({ scripted: false, clear }).root.querySelector<HTMLButtonElement>(
        ".clear",
      )?.disabled,
    ).toBe(true);
  });

  it("takes a press on its padding to the entry, and leaves a chip's text where focus is", () => {
    const { root, entry } = draw({
      chips: html`<span class="ds query-chip"><i>text</i></span>`,
    });
    document.body.append(root);
    const onPadding = new MouseEvent("mousedown", {
      bubbles: true,
      cancelable: true,
    });
    const onChip = new MouseEvent("mousedown", {
      bubbles: true,
      cancelable: true,
    });

    root.querySelector("i")?.dispatchEvent(onChip);
    const focusedAfterChip = document.activeElement;
    root.querySelector(".field")?.dispatchEvent(onPadding);

    expect(onChip.defaultPrevented).toBe(true);
    expect(focusedAfterChip).not.toBe(entry);
    expect(onPadding.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(entry);
    root.remove();
  });
});
