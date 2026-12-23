import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import {
  Bound,
  expectNoAxeViolations,
  readBound,
  SelectChildren,
} from "../../../testing/index.js";
import { createFormState } from "../../utils/index.js";
import type { SelectOption } from "../types.js";
import { SelectInput } from "./index.js";

const groupedOptions: readonly SelectOption[] = [
  { value: "", label: "Any" },
  {
    label: "Citrus",
    options: [
      { value: "lemon", label: "Lemon" },
      { value: "lime", label: "Lime", lang: "en" },
    ],
  },
  {
    label: "Out of season",
    disabled: true,
    options: [{ value: "fig", label: "Fig" }],
  },
];

describe("SelectInput with option groups", () => {
  it("renders flat and grouped options, including disabled groups, and binds single selection", async () => {
    const page = await render(Bound, {
      of: SelectInput,
      options: groupedOptions,
      "aria-label": "Fruit",
      value: "lemon",
    });
    const groups = page.container.querySelectorAll("optgroup");
    expect(groups).toHaveLength(2);
    expect(groups[0]?.label).toBe("Citrus");
    expect(groups[0]?.disabled).toBe(false);
    expect(groups[1]?.label).toBe("Out of season");
    expect(groups[1]?.disabled).toBe(true);
    await userEvent.selectOptions(page.getByRole("combobox"), "lime");
    await expect.poll(() => readBound(page.container)).toBe("lime");
    await expectNoAxeViolations(page.container);
  });

  it("binds multiple selection across option groups", async () => {
    const page = await render(Bound, {
      of: SelectInput,
      options: groupedOptions,
      multiple: true,
      "aria-label": "Fruits",
      value: ["lemon"],
    });
    const select = page.container.querySelector("select") as HTMLSelectElement;
    expect([...select.selectedOptions].map((option) => option.value)).toEqual([
      "lemon",
    ]);
    await userEvent.selectOptions(page.getByRole("listbox"), ["lemon", "lime"]);
    await expect
      .poll(() => readBound(page.container))
      .toEqual(["lemon", "lime"]);
  });

  it("renders an empty select when neither options nor children are provided at runtime", async () => {
    const page = await render(SelectInput, { "aria-label": "Empty" } as never);
    const select = page.container.querySelector("select") as HTMLSelectElement;
    expect(select.options).toHaveLength(0);
  });
});

describe("SelectInput with custom children", () => {
  it("binds single selection with consumer optgroups and passes axe", async () => {
    const page = await render(SelectChildren, {
      mode: "input",
      value: "lemon",
    });
    const select = page.container.querySelector("select") as HTMLSelectElement;
    expect(select.value).toBe("lemon");
    expect(page.container.querySelectorAll("optgroup")).toHaveLength(2);
    await userEvent.selectOptions(page.getByRole("combobox"), "lime");
    await expect.poll(() => readBound(page.container)).toBe("lime");
    await expectNoAxeViolations(page.container);
  });

  it("binds multiple selection with consumer optgroups", async () => {
    const page = await render(SelectChildren, {
      mode: "input",
      multiple: true,
      value: ["lemon"],
    });
    const select = page.container.querySelector("select") as HTMLSelectElement;
    expect([...select.selectedOptions].map((option) => option.value)).toEqual([
      "lemon",
    ]);
    await userEvent.selectOptions(page.getByRole("listbox"), ["lemon", "lime"]);
    await expect
      .poll(() => readBound(page.container))
      .toEqual(["lemon", "lime"]);
  });

  it("forwards children through SelectField", async () => {
    const fieldPage = await render(SelectChildren, {
      mode: "field",
      value: "lemon",
    });
    await userEvent.selectOptions(fieldPage.getByRole("combobox"), "lime");
    await expect.poll(() => readBound(fieldPage.container)).toBe("lime");
    await expectNoAxeViolations(fieldPage.container);
  });

  it("forwards children through Field", async () => {
    const routedPage = await render(SelectChildren, {
      mode: "routed",
      value: "lemon",
    });
    await userEvent.selectOptions(routedPage.getByRole("combobox"), "lime");
    await expect.poll(() => readBound(routedPage.container)).toBe("lime");
    await expectNoAxeViolations(routedPage.container);
  });

  it("leaves an unset single selection unset on mount", async () => {
    const page = await render(SelectChildren, { mode: "input" });
    const select = page.container.querySelector("select") as HTMLSelectElement;
    expect(select.selectedIndex).toBe(0);
    expect(readBound(page.container)).toBeNull();
  });
});

describe("SelectInput form reset with optgroups and children", () => {
  it("returns children to their initial value on a native reset", async () => {
    // The form stays apart from the printed value: WebKit resets an `<output>`
    // inside a form along with its controls.
    const form = document.createElement("form");
    form.id = "fruit-form";
    document.body.append(form);
    onTestFinished(() => form.remove());
    const page = await render(SelectChildren, {
      mode: "input",
      value: "lemon",
      form: form.id,
    });
    const select = page.container.querySelector("select") as HTMLSelectElement;
    await userEvent.selectOptions(page.getByRole("combobox"), "lime");
    await expect.poll(() => readBound(page.container)).toBe("lime");

    form.reset();

    await expect.poll(() => readBound(page.container)).toBe("lemon");
    expect(select.value).toBe("lemon");
  });

  it("resets single and multiple grouped and children selects via form owner", async () => {
    const owner = createFormState<Record<string, unknown>>({
      defaultValues: {
        grouped: "lemon",
        groupedMulti: ["lemon"],
        custom: "lemon",
        customMulti: ["lemon"],
      },
    });
    const page = await render(SelectChildren, {
      mode: "form",
      owner,
    });
    await userEvent.selectOptions(page.getByLabelText("Grouped"), "lime");
    await userEvent.selectOptions(page.getByLabelText("Grouped multi"), [
      "lemon",
      "lime",
    ]);
    await userEvent.selectOptions(page.getByLabelText("Custom"), "lime");
    await userEvent.selectOptions(page.getByLabelText("Custom multi"), [
      "lemon",
      "lime",
    ]);
    await expect.poll(() => owner.values.grouped).toBe("lime");
    await expect
      .poll(() => $state.snapshot(owner.values.groupedMulti))
      .toEqual(["lemon", "lime"]);
    await expect.poll(() => owner.values.custom).toBe("lime");
    await expect
      .poll(() => $state.snapshot(owner.values.customMulti))
      .toEqual(["lemon", "lime"]);

    owner.reset();
    flushSync();

    expect(
      (page.getByLabelText("Grouped").element() as HTMLSelectElement).value,
    ).toBe("lemon");
    expect(
      [
        ...(page.getByLabelText("Grouped multi").element() as HTMLSelectElement)
          .selectedOptions,
      ].map((option) => option.value),
    ).toEqual(["lemon"]);
    expect(
      (page.getByLabelText("Custom").element() as HTMLSelectElement).value,
    ).toBe("lemon");
    expect(
      [
        ...(page.getByLabelText("Custom multi").element() as HTMLSelectElement)
          .selectedOptions,
      ].map((option) => option.value),
    ).toEqual(["lemon"]);
  });

  it("resets native selects with optgroups and children on form.reset()", async () => {
    const page = await render(SelectChildren, { mode: "form" });
    const form = page.container.querySelector("form") as HTMLFormElement;
    await userEvent.selectOptions(page.getByLabelText("Grouped"), "lime");
    await userEvent.selectOptions(page.getByLabelText("Custom"), "lime");
    expect(
      (page.getByLabelText("Grouped").element() as HTMLSelectElement).value,
    ).toBe("lime");
    expect(
      (page.getByLabelText("Custom").element() as HTMLSelectElement).value,
    ).toBe("lime");

    form.reset();

    expect(
      (page.getByLabelText("Grouped").element() as HTMLSelectElement).value,
    ).toBe("");
    expect(
      (page.getByLabelText("Custom").element() as HTMLSelectElement).value,
    ).toBe("");
  });
});
