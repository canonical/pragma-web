import { flushSync, hydrate, unmount } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import {
  expectNoAxeViolations,
  HydrationCombobox,
  HydrationMultipleCombobox,
  serveFixture,
} from "../../../testing/index.js";
import { Field } from "../../pattern/Field/index.js";
import { ComboboxField } from "./index.js";

const options = [
  { value: "apple", label: "Apple", count: 5 },
  { value: "banana", label: "Banana", count: 12 },
  { value: "cherry", label: "Cherry", count: 8 },
];

describe("ComboboxField", () => {
  it("renders labelled field chrome with ARIA description, error, and danger styling", async () => {
    const page = await render(ComboboxField, {
      name: "fruit",
      label: "Fruit",
      description: "Seasonal only",
      error: "Pick a fruit",
      options,
    });

    expect(page.container.querySelector(".ds.field.danger")).not.toBeNull();
    expect(page.container.querySelector(".ds.combobox-input")).not.toBeNull();
    const input = page.container.querySelector(
      'input[role="combobox"]',
    ) as HTMLInputElement;
    const label = page.container.querySelector("label") as HTMLLabelElement;
    expect(label.htmlFor).toBe(input.id);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.required).toBe(false);
    expect(input.getAttribute("aria-errormessage")).toMatch(/-error$/);
    await expectNoAxeViolations(page.container);
  });

  it("clears bound value when hidden by condition and routes through Field inputType='combobox'", async () => {
    let show = true;
    const page = await render(Field, {
      inputType: "combobox",
      name: "fruit",
      label: "Fruit",
      options,
      value: "apple",
      condition: () => show,
    });

    const input = page.container.querySelector(
      'input[role="combobox"]',
    ) as HTMLInputElement;
    expect(input.value).toBe("Apple");

    show = false;
    await page.rerender({
      inputType: "combobox",
      name: "fruit",
      label: "Fruit",
      options,
      value: "apple",
      condition: () => show,
    });
    flushSync();
    expect(page.container.querySelector('input[role="combobox"]')).toBeNull();
  });

  it("hydrates single and multiple server-rendered combobox fields cleanly", async () => {
    const singleHost = await serveFixture("HydrationCombobox");
    const singleApp = hydrate(HydrationCombobox, { target: singleHost });
    const singleInput = singleHost.querySelector(
      'input[role="combobox"]',
    ) as HTMLInputElement;
    expect(singleInput.value).toBe("Banana");
    unmount(singleApp);

    const multiHost = await serveFixture("HydrationMultipleCombobox");
    const multiApp = hydrate(HydrationMultipleCombobox, { target: multiHost });
    expect(multiHost.querySelectorAll("button.ds.chip")).toHaveLength(2);
    unmount(multiApp);
  });
});
