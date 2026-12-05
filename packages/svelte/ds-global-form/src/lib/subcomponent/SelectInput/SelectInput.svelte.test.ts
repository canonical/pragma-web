import { describe, expect, it, onTestFinished } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { Bound, readBound } from "../../../testing/index.js";
import { SelectInput } from "./index.js";

const options = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
  { value: "cherry", label: "Cherry" },
];

/**
 * Renders a bound multiple select that joins a form through its `form`
 * attribute. The Bound fixture's `<output>` stays outside the form: a reset
 * also resets an `<output>`, and WebKit replaces its text node, which would
 * leave the printed value stale.
 */
async function renderInForm(value?: string[]) {
  const form = document.body.appendChild(document.createElement("form"));
  form.id = "fruit-form";
  onTestFinished(() => form.remove());
  const page = await render(Bound, {
    of: SelectInput,
    name: "fruit",
    "aria-label": "Fruit",
    multiple: true,
    options,
    value,
    form: form.id,
  });
  return { form, page, select: page.getByRole("listbox", { name: "Fruit" }) };
}

describe("SelectInput", () => {
  describe("multiple, on a form reset", () => {
    it("returns to the selection it was first rendered with, and binds it", async () => {
      const { form, page, select } = await renderInForm(["apple"]);
      await userEvent.selectOptions(select, ["banana", "cherry"]);
      await expect
        .poll(() => readBound(page.container))
        .toEqual(["banana", "cherry"]);
      form.reset();
      await expect.poll(() => readBound(page.container)).toEqual(["apple"]);
      await expect.element(select).toHaveValue(["apple"]);
    });

    it("tells a different selection of the same size from the default", async () => {
      const { form, page, select } = await renderInForm(["apple"]);
      await userEvent.selectOptions(select, ["banana"]);
      await expect.poll(() => readBound(page.container)).toEqual(["banana"]);
      form.reset();
      await expect.poll(() => readBound(page.container)).toEqual(["apple"]);
    });

    it("keeps its `selected` attributes on the default selection", async () => {
      const { select } = await renderInForm(["apple"]);
      await userEvent.selectOptions(select, ["banana"]);
      const element = select.element() as HTMLSelectElement;
      expect(
        [...element.options]
          .filter((option) => option.defaultSelected)
          .map(({ value }) => value),
      ).toEqual(["apple"]);
    });

    it("leaves a binding that already agrees with the default alone", async () => {
      const { form, page, select } = await renderInForm();
      form.reset();
      await expect.element(select).toHaveValue([]);
      await Promise.resolve();
      expect(readBound(page.container)).toBeNull();
    });

    it("leaves an unchanged selection alone", async () => {
      const { form, page, select } = await renderInForm(["apple"]);
      form.reset();
      await expect.element(select).toHaveValue(["apple"]);
      await Promise.resolve();
      expect(readBound(page.container)).toEqual(["apple"]);
    });
  });
});
