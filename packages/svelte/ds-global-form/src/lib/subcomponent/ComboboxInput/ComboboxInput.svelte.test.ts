import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { expectNoAxeViolations } from "../../../testing/index.js";
import type { ComboboxItem } from "../ComboboxPopover/index.js";
import { ComboboxInput } from "./index.js";

const fruits: ComboboxItem[] = [
  { value: "apple", label: "Apple", count: 5 },
  { value: "banana", label: "Banana", count: 12 },
  { value: "cherry", label: "Cherry", count: 8 },
  { value: "fig", label: "Fig", disabled: true },
];

const manyFruits: ComboboxItem[] = Array.from({ length: 25 }, (_, index) => ({
  value: `fruit-${index}`,
  label: `Fruit ${index}`,
}));

const groupedOptions: ComboboxItem[] = [
  {
    id: "citrus",
    label: "Citrus",
    options: [
      { value: "lemon", label: "Lemon", count: 4 },
      { value: "orange", label: "Orange", count: 9 },
    ],
  },
  {
    id: "berries",
    label: "Berries",
    defaultExpanded: false,
    options: [{ value: "strawberry", label: "Strawberry", count: 15 }],
  },
];

const getInput = (container: HTMLElement) =>
  container.querySelector('input[role="combobox"]') as HTMLInputElement;

const press = (target: Element, key: string) => {
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
  flushSync();
};

const typeQuery = (input: HTMLInputElement, text: string) => {
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
};

describe("ComboboxInput", () => {
  describe("single-select behavior", () => {
    it("opens on click, filters options, commits selection, posts hidden input, and handles outside close & blur", async () => {
      const onchange = vi.fn();
      const onfocus = vi.fn();
      const onblur = vi.fn();
      const page = await render(ComboboxInput, {
        "aria-label": "Fruit",
        name: "fruit",
        options: fruits,
        placeholder: "Select a fruit",
        onchange,
        onfocus,
        onblur,
      });

      const input = getInput(page.container);
      expect(input.getAttribute("aria-expanded")).toBe("false");
      expect(
        page.container.querySelector(".suffix use")?.getAttribute("href"),
      ).toBe("/icons/chevron-down.svg#chevron-down");

      input.focus();
      input.click();
      flushSync();
      expect(onfocus).toHaveBeenCalledTimes(1);
      expect(input.getAttribute("aria-expanded")).toBe("true");
      expect(
        page.container.querySelector(".suffix use")?.getAttribute("href"),
      ).toBe("/icons/chevron-up.svg#chevron-up");

      // Typing filters options.
      typeQuery(input, "ban");
      expect(page.container.querySelectorAll('[role="option"]')).toHaveLength(
        1,
      );

      // Selecting commits value and closes popover.
      (page.container.querySelector('[role="option"]') as HTMLElement).click();
      flushSync();
      expect(onchange).toHaveBeenCalledWith("banana");
      expect(input.value).toBe("Banana");
      expect(input.getAttribute("aria-expanded")).toBe("false");

      const hidden = page.container.querySelector(
        'input[type="hidden"][name="fruit"]',
      ) as HTMLInputElement;
      expect(hidden.value).toBe("banana");

      // Trigger mousedown toggles open/close; clicking inside input ignores trigger toggle.
      const trigger = page.container.querySelector(".trigger") as HTMLElement;
      trigger.dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, cancelable: true }),
      );
      flushSync();
      expect(input.getAttribute("aria-expanded")).toBe("true");

      input.dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, cancelable: true }),
      );
      flushSync();
      expect(input.getAttribute("aria-expanded")).toBe("true");

      trigger.dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, cancelable: true }),
      );
      flushSync();
      expect(input.getAttribute("aria-expanded")).toBe("false");

      // Open and click outside via pointerdown closes popover.
      trigger.dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, cancelable: true }),
      );
      flushSync();
      expect(input.getAttribute("aria-expanded")).toBe("true");
      // Pointerdown inside root stays open.
      trigger.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      flushSync();
      expect(input.getAttribute("aria-expanded")).toBe("true");
      // Pointerdown outside root closes.
      document.body.dispatchEvent(
        new PointerEvent("pointerdown", { bubbles: true }),
      );
      flushSync();
      expect(input.getAttribute("aria-expanded")).toBe("false");

      // Uncommitted typed query restores selected label on focusout outside root.
      typeQuery(input, "partial");
      expect(input.value).toBe("partial");
      const root = page.container.querySelector(
        ".ds.combobox-input",
      ) as HTMLElement;
      // Focus moving within root does not close or call onblur.
      root.dispatchEvent(
        new FocusEvent("focusout", { bubbles: true, relatedTarget: trigger }),
      );
      flushSync();
      expect(onblur).not.toHaveBeenCalled();

      root.dispatchEvent(
        new FocusEvent("focusout", { bubbles: true, relatedTarget: null }),
      );
      flushSync();
      expect(onblur).toHaveBeenCalledTimes(1);
      expect(input.value).toBe("Banana");
      expect(input.getAttribute("aria-expanded")).toBe("false");
    });

    it("normalizes array and empty-string values and supports resolveOptionLabel", async () => {
      const custom = await render(ComboboxInput, {
        "aria-label": "Custom",
        options: fruits,
        value: ["custom-id", "ignored"],
        resolveOptionLabel: (val) => `Resolved: ${val}`,
      });
      expect(getInput(custom.container).value).toBe("Resolved: custom-id");

      const rawFallback = await render(ComboboxInput, {
        "aria-label": "Raw",
        options: fruits,
        value: "unknown-id",
      });
      expect(getInput(rawFallback.container).value).toBe("unknown-id");

      const empty = await render(ComboboxInput, {
        "aria-label": "Empty",
        options: fruits,
        value: "",
      });
      expect(getInput(empty.container).value).toBe("");
    });
  });

  describe("multi-select, chips, roving tabindex, and grouped options", () => {
    it("renders chips, badge suffix, hidden inputs, and supports footer actions & chip removal", async () => {
      const onchange = vi.fn();
      const onreset = vi.fn();
      const page = await render(ComboboxInput, {
        "aria-label": "Fruits",
        name: "fruits",
        multiple: true,
        showFooter: true,
        options: fruits,
        value: ["apple"],
        initialSelectedValues: ["apple"],
        onchange,
        onreset,
      });

      expect(
        page.container.querySelector('button[aria-label="Remove Apple"]'),
      ).not.toBeNull();
      expect(
        page.container.querySelector(".suffix .ds.badge")?.textContent?.trim(),
      ).toBe("1");

      const input = getInput(page.container);
      input.click();
      flushSync();
      const bananaOption = [
        ...page.container.querySelectorAll<HTMLElement>('[role="option"]'),
      ].find((el) => el.textContent?.includes("Banana")) as HTMLElement;
      bananaOption.click();
      flushSync();
      expect(onchange).toHaveBeenLastCalledWith(["apple", "banana"]);

      const hiddenValues = [
        ...page.container.querySelectorAll<HTMLInputElement>(
          'input[type="hidden"][name="fruits"]',
        ),
      ].map((el) => el.value);
      expect(hiddenValues).toEqual(["apple", "banana"]);

      // Clicking chip while unfocused removes without stealing focus from input.
      input.focus();
      const removeApple = page.container.querySelector(
        'button[aria-label="Remove Apple"]',
      ) as HTMLButtonElement;
      removeApple.click();
      flushSync();
      expect(onchange).toHaveBeenLastCalledWith(["banana"]);

      // Footer Select all, Reset, Clear.
      const footerBtns = [
        ...page.container.querySelectorAll<HTMLButtonElement>(
          ".footer .action",
        ),
      ];
      footerBtns[0].click();
      flushSync();
      expect(onchange).toHaveBeenLastCalledWith(["banana", "apple", "cherry"]);

      footerBtns[2].click();
      flushSync();
      expect(onchange).toHaveBeenLastCalledWith(["apple"]);
      expect(onreset).toHaveBeenCalledTimes(1);

      footerBtns[1].click();
      flushSync();
      expect(onchange).toHaveBeenLastCalledWith([]);
      expect(page.container.querySelector(".suffix .ds.badge")).toBeNull();
    });

    it("manages roving tabindex across chips via ArrowLeft, ArrowRight, Backspace, Delete, and focused click", async () => {
      const page = await render(ComboboxInput, {
        "aria-label": "Fruits",
        multiple: true,
        options: fruits,
        value: ["apple", "banana", "cherry"],
      });

      const input = getInput(page.container);
      input.focus();

      // ArrowLeft from empty input moves focus to last chip.
      press(input, "ArrowLeft");
      expect(document.activeElement?.getAttribute("aria-label")).toBe(
        "Remove Cherry",
      );

      // ArrowLeft moves to middle chip, ArrowLeft to first, ArrowLeft stays at 0.
      press(document.activeElement as Element, "ArrowLeft");
      expect(document.activeElement?.getAttribute("aria-label")).toBe(
        "Remove Banana",
      );
      press(document.activeElement as Element, "ArrowLeft");
      expect(document.activeElement?.getAttribute("aria-label")).toBe(
        "Remove Apple",
      );
      press(document.activeElement as Element, "ArrowLeft");
      expect(document.activeElement?.getAttribute("aria-label")).toBe(
        "Remove Apple",
      );

      // ArrowRight moves forward across chips and back to input.
      press(document.activeElement as Element, "ArrowRight");
      expect(document.activeElement?.getAttribute("aria-label")).toBe(
        "Remove Banana",
      );
      press(document.activeElement as Element, "ArrowRight");
      expect(document.activeElement?.getAttribute("aria-label")).toBe(
        "Remove Cherry",
      );
      press(document.activeElement as Element, "ArrowRight");
      expect(document.activeElement).toBe(input);

      // Unhandled key on a chip does nothing; Delete on middle chip focuses next chip.
      press(input, "ArrowLeft");
      press(document.activeElement as Element, "ArrowLeft");
      press(document.activeElement as Element, "Tab");
      press(document.activeElement as Element, "Delete");
      expect(document.activeElement?.getAttribute("aria-label")).toBe(
        "Remove Cherry",
      );

      // Backspace on last chip focuses previous chip.
      press(document.activeElement as Element, "Backspace");
      expect(document.activeElement?.getAttribute("aria-label")).toBe(
        "Remove Apple",
      );

      // Focused click on the only remaining chip returns focus to input.
      (document.activeElement as HTMLButtonElement).click();
      flushSync();
      expect(document.activeElement).toBe(input);

      // Backspace on empty input removes last chip; Backspace with typed text leaves chips intact.
      await page.rerender({
        "aria-label": "Fruits",
        multiple: true,
        options: fruits,
        value: ["apple", "banana"],
      });
      typeQuery(input, "ch");
      press(input, "Backspace");
      expect(page.container.querySelectorAll("button.ds.chip")).toHaveLength(2);
      typeQuery(input, "");
      press(input, "Backspace");
      expect(page.container.querySelectorAll("button.ds.chip")).toHaveLength(1);
    });

    it("supports grouped options, group checkboxes, and Escape from inside the popover", async () => {
      const onchange = vi.fn();
      const page = await render(ComboboxInput, {
        "aria-label": "Produce",
        multiple: true,
        showGroupCounts: true,
        showFooter: true,
        options: groupedOptions,
        value: ["lemon"],
        onchange,
      });

      const input = getInput(page.container);
      input.click();
      flushSync();
      expect(input.getAttribute("aria-expanded")).toBe("true");
      expect(input.hasAttribute("aria-activedescendant")).toBe(false);

      const citrusCheckbox = page.container.querySelector(
        'input[aria-label="Select all in Citrus"]',
      ) as HTMLInputElement;
      citrusCheckbox.click();
      flushSync();
      expect(onchange).toHaveBeenCalledWith(["lemon", "orange"]);

      // Escape pressed while focused inside popover closes popover and returns focus to input.
      citrusCheckbox.focus();
      press(citrusCheckbox, "Escape");
      expect(input.getAttribute("aria-expanded")).toBe("false");
      expect(document.activeElement).toBe(input);
    });
  });

  describe("keyboard navigation on flat lists", () => {
    it("supports ArrowDown, ArrowUp, Home, End, PageDown, PageUp, Enter, and Escape in single and multiple modes", async () => {
      const onkeydown = vi.fn();
      const page = await render(ComboboxInput, {
        "aria-label": "Many",
        options: manyFruits,
        onkeydown,
      });

      const input = getInput(page.container);
      // Closed Home/End/PageUp/PageDown leave list closed.
      for (const key of ["Home", "End", "PageUp", "PageDown"]) {
        press(input, key);
      }
      expect(input.getAttribute("aria-expanded")).toBe("false");

      // ArrowDown opens at 0, steps forward, wraps at end; ArrowUp wraps at start.
      press(input, "ArrowDown");
      expect(input.getAttribute("aria-expanded")).toBe("true");
      expect(input.getAttribute("aria-activedescendant")).toContain("fruit-0");
      press(input, "ArrowDown");
      expect(input.getAttribute("aria-activedescendant")).toContain("fruit-1");

      press(input, "End");
      expect(input.getAttribute("aria-activedescendant")).toContain("fruit-24");
      press(input, "ArrowDown");
      expect(input.getAttribute("aria-activedescendant")).toContain("fruit-0");
      press(input, "ArrowUp");
      expect(input.getAttribute("aria-activedescendant")).toContain("fruit-24");
      press(input, "ArrowUp");
      expect(input.getAttribute("aria-activedescendant")).toContain("fruit-23");

      // Home, PageDown, PageUp.
      press(input, "Home");
      expect(input.getAttribute("aria-activedescendant")).toContain("fruit-0");
      press(input, "PageDown");
      expect(input.getAttribute("aria-activedescendant")).toContain("fruit-10");
      press(input, "PageUp");
      expect(input.getAttribute("aria-activedescendant")).toContain("fruit-0");

      // Enter selects highlighted option and closes in single mode.
      press(input, "Enter");
      expect(input.value).toBe("Fruit 0");
      expect(input.getAttribute("aria-expanded")).toBe("false");

      // Escape on closed single combobox clears selection.
      press(input, "Escape");
      expect(input.value).toBe("");
      // Second Escape when already empty is a no-op.
      press(input, "Escape");
      expect(input.value).toBe("");

      // ArrowUp when closed opens at last option; Escape closes.
      press(input, "ArrowUp");
      expect(input.getAttribute("aria-activedescendant")).toContain("fruit-24");
      press(input, "Escape");
      expect(input.getAttribute("aria-expanded")).toBe("false");

      // Empty filtered list handles ArrowDown/ArrowUp/PageDown/PageUp cleanly without error.
      typeQuery(input, "no-such-fruit");
      for (const key of [
        "ArrowDown",
        "ArrowUp",
        "PageDown",
        "PageUp",
        "Home",
        "End",
      ]) {
        press(input, key);
      }
      press(input, "Escape");

      // Multiple mode: Enter toggles selection on/off and keeps popover open; Escape clears typed text but keeps chips.
      const multi = await render(ComboboxInput, {
        "aria-label": "Multi",
        multiple: true,
        options: fruits,
        value: [],
      });
      const multiInput = getInput(multi.container);
      press(multiInput, "ArrowDown");
      press(multiInput, "Enter");
      expect(multi.container.querySelectorAll("button.ds.chip")).toHaveLength(
        1,
      );
      expect(multiInput.getAttribute("aria-expanded")).toBe("true");
      // Pressing Enter again deselects the same option.
      press(multiInput, "Enter");
      expect(multi.container.querySelectorAll("button.ds.chip")).toHaveLength(
        0,
      );

      typeQuery(multiInput, "app");
      press(multiInput, "Escape");
      expect(multiInput.getAttribute("aria-expanded")).toBe("false");
      press(multiInput, "Escape");
      expect(multiInput.value).toBe("");
      press(multiInput, "Escape");

      // Consumer onkeydown preventDefault suppresses combobox key handling.
      const blocked = await render(ComboboxInput, {
        "aria-label": "Blocked",
        options: fruits,
        onkeydown: (event) => event.preventDefault(),
      });
      const blockedInput = getInput(blocked.container);
      press(blockedInput, "ArrowDown");
      expect(blockedInput.getAttribute("aria-expanded")).toBe("false");
    });
  });

  describe("readonly and disabled states", () => {
    it("renders lock icon suffix and static chips when readonly, and blocks interaction when disabled", async () => {
      const onchange = vi.fn();
      const ro = await render(ComboboxInput, {
        "aria-label": "Locked",
        name: "locked",
        multiple: true,
        readonly: true,
        options: fruits,
        value: ["apple", "banana"],
        onchange,
      });

      const roInput = getInput(ro.container);
      expect(roInput.readOnly).toBe(true);
      expect(
        ro.container.querySelector(".suffix use")?.getAttribute("href"),
      ).toBe("/icons/locked.svg#locked");
      expect(ro.container.querySelectorAll("span.ds.chip")).toHaveLength(2);
      expect(ro.container.querySelectorAll("button.ds.chip")).toHaveLength(0);

      roInput.click();
      press(roInput, "ArrowDown");
      (ro.container.querySelector(".trigger") as HTMLElement).dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, cancelable: true }),
      );
      roInput.dispatchEvent(new Event("input", { bubbles: true }));
      (ro.container.querySelector('[role="option"]') as HTMLElement).click();
      flushSync();
      expect(roInput.getAttribute("aria-expanded")).toBe("false");
      expect(onchange).not.toHaveBeenCalled();

      const dis = await render(ComboboxInput, {
        "aria-label": "Disabled",
        multiple: true,
        disabled: true,
        options: fruits,
        value: ["apple"],
        onchange,
      });
      const disInput = getInput(dis.container);
      expect(disInput.disabled).toBe(true);
      const disChip = dis.container.querySelector(
        'button[aria-label="Remove Apple"]',
      ) as HTMLButtonElement;
      expect(disChip.disabled).toBe(true);
      press(disChip, "Backspace");
      disInput.click();
      (dis.container.querySelector(".trigger") as HTMLElement).dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, cancelable: true }),
      );
      flushSync();
      expect(disInput.getAttribute("aria-expanded")).toBe("false");
      expect(onchange).not.toHaveBeenCalled();

      // Disabled hidden inputs are disabled and excluded from FormData.
      const form = document.createElement("form");
      document.body.append(form);
      const formDisabled = await render(ComboboxInput, {
        target: form,
        props: {
          "aria-label": "Disabled form combobox",
          name: "fruits",
          multiple: true,
          disabled: true,
          options: fruits,
          value: ["apple", "banana"],
        },
      });
      const hiddenInputs = [
        ...formDisabled.container.querySelectorAll<HTMLInputElement>(
          'input[type="hidden"][name="fruits"]',
        ),
      ];
      expect(hiddenInputs).toHaveLength(2);
      expect(hiddenInputs.every((el) => el.disabled)).toBe(true);
      expect(new FormData(form).getAll("fruits")).toEqual([]);
      formDisabled.unmount();
      form.remove();

      // Duplicate values are deduplicated and consumer onclick composes cleanly.
      const onclick = vi.fn();
      const dedup = await render(ComboboxInput, {
        "aria-label": "Deduped",
        name: "deduped",
        multiple: true,
        options: fruits,
        value: ["apple", "apple", "banana", "apple"],
        onclick,
      });
      expect(dedup.container.querySelectorAll(".ds.chip")).toHaveLength(2);
      expect(
        dedup.container.querySelectorAll(
          'input[type="hidden"][name="deduped"]',
        ),
      ).toHaveLength(2);
      const dedupInput = getInput(dedup.container);
      dedupInput.click();
      flushSync();
      expect(onclick).toHaveBeenCalledTimes(1);
      expect(dedupInput.getAttribute("aria-expanded")).toBe("true");
    });
  });

  describe("accessibility checks", () => {
    it("has no axe violations across single, multiple, grouped, readonly, disabled, and invalid states", async () => {
      const single = await render(ComboboxInput, {
        "aria-label": "Fruit",
        options: fruits,
        value: "apple",
      });
      await expectNoAxeViolations(single.container);

      const multiOpen = await render(ComboboxInput, {
        "aria-label": "Fruits",
        multiple: true,
        showFooter: true,
        options: fruits,
        value: ["apple", "banana"],
      });
      getInput(multiOpen.container).click();
      flushSync();
      await expectNoAxeViolations(multiOpen.container);

      const groupedOpen = await render(ComboboxInput, {
        "aria-label": "Produce",
        multiple: true,
        showGroupCounts: true,
        showFooter: true,
        options: groupedOptions,
        value: ["lemon"],
      });
      getInput(groupedOpen.container).click();
      flushSync();
      await expectNoAxeViolations(groupedOpen.container);

      const emptyOpen = await render(ComboboxInput, {
        "aria-label": "No match",
        options: fruits,
      });
      typeQuery(getInput(emptyOpen.container), "zzz");
      await expectNoAxeViolations(emptyOpen.container);

      const readonlyPage = await render(ComboboxInput, {
        "aria-label": "Locked",
        multiple: true,
        readonly: true,
        options: fruits,
        value: ["apple"],
      });
      await expectNoAxeViolations(readonlyPage.container);

      const disabledPage = await render(ComboboxInput, {
        "aria-label": "Disabled",
        multiple: true,
        disabled: true,
        options: fruits,
        value: ["apple"],
      });
      await expectNoAxeViolations(disabledPage.container);
    });
  });

  describe("in a small window", () => {
    // 1280 x 1024 at 400% zoom.
    beforeEach(() => page.viewport(320, 256));
    afterEach(() => page.viewport(414, 896));

    it("shows the list and its footer beside the input, and whole labels", async () => {
      const { container } = await render(ComboboxInput, {
        "aria-label": "Fruit",
        multiple: true,
        showFooter: true,
        options: [
          { value: "long", label: "Donaudampfschifffahrt ".repeat(4) },
          ...manyFruits,
        ],
      });
      const input = getInput(container);
      press(input, "ArrowDown");

      const readBox = (selector: string) =>
        container.querySelector(selector)?.getBoundingClientRect() as DOMRect;
      const footer = readBox(".footer");
      expect(footer.top).toBeGreaterThanOrEqual(readBox(".trigger").bottom);
      expect(footer.bottom).toBeLessThanOrEqual(window.innerHeight);
      const label = container.querySelector(".option .label") as HTMLElement;
      expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    });
  });
});
