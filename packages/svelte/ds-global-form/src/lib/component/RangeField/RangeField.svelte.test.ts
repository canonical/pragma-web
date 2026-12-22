import { describe, expect, it, onTestFinished } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { Bound, readBound } from "../../../testing/index.js";
import { RangeField } from "./index.js";

/**
 * Places an empty form in the document, for a field to join through its
 * `form` attribute. The Bound fixture's `<output>` stays outside the form: a
 * reset also resets an `<output>`, and WebKit replaces its text node, which
 * would leave the printed value stale.
 */
function createForm(): HTMLFormElement {
  const form = document.body.appendChild(document.createElement("form"));
  form.id = "range-form";
  onTestFinished(() => form.remove());
  return form;
}

describe("RangeField", () => {
  it("writes the native default to the binding when it has no value", async () => {
    const page = await render(Bound, {
      of: RangeField,
      name: "volume",
      min: 0,
      max: 10,
      step: 3,
    });
    await expect.poll(() => readBound(page.container)).toBe(6);
    await expect.element(page.getByRole("spinbutton")).toHaveValue(6);
    await expect
      .element(page.getByRole("slider", { name: "volume (slider)" }))
      .toHaveValue("6");
  });

  it("writes its default value to the binding when it has no value", async () => {
    const page = await render(Bound, {
      of: RangeField,
      name: "volume",
      min: 0,
      max: 10,
      defaultValue: 2,
    });
    await expect.poll(() => readBound(page.container)).toBe(2);
  });

  it("keeps a bound value", async () => {
    const page = await render(Bound, {
      of: RangeField,
      name: "volume",
      min: 0,
      max: 10,
      value: 9,
    });
    await expect.element(page.getByRole("spinbutton")).toHaveValue(9);
    expect(readBound(page.container)).toBe(9);
  });

  it("is never required, since it always has a value", async () => {
    const page = await render(RangeField, { name: "volume", min: 0, max: 10 });
    const number = page.getByRole("spinbutton");
    await expect.element(number).not.toHaveAttribute("required");
    await expect.element(number).not.toHaveAttribute("aria-required");
  });

  it("restores its default to the binding on a form reset", async () => {
    const form = createForm();
    const page = await render(Bound, {
      of: RangeField,
      name: "volume",
      min: 0,
      max: 10,
      form: form.id,
    });
    await userEvent.fill(page.getByRole("spinbutton"), "8");
    await expect.poll(() => readBound(page.container)).toBe(8);
    form.reset();
    await expect.poll(() => readBound(page.container)).toBe(5);
    await expect.element(page.getByRole("spinbutton")).toHaveValue(5);
  });
});
