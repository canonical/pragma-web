import { describe, expect, it, onTestFinished, vi } from "vitest";
import listenToFormReset from "./listenToFormReset.js";

/** Renders a form with one text input typed into, in the document. */
function createForm(): { form: HTMLFormElement; input: HTMLInputElement } {
  const form = document.body.appendChild(document.createElement("form"));
  onTestFinished(() => form.remove());
  form.innerHTML = '<input name="name" value="Ada" />';
  const input = form.querySelector("input") as HTMLInputElement;
  input.value = "Bob";
  return { form, input };
}

describe("listenToFormReset", () => {
  it("calls back once the reset restored the default values", async () => {
    const { form, input } = createForm();
    const read = vi.fn(() => input.value);
    listenToFormReset(input, read);
    form.reset();
    expect(read).not.toHaveBeenCalled();
    await expect.poll(() => read.mock.results.at(0)?.value).toBe("Ada");
  });

  it("ignores a cancelled reset", async () => {
    const { form, input } = createForm();
    const onReset = vi.fn();
    listenToFormReset(input, onReset);
    form.addEventListener("reset", (event) => event.preventDefault());
    form.reset();
    await Promise.resolve();
    await Promise.resolve();
    expect(onReset).not.toHaveBeenCalled();
  });

  it("stops listening when the returned function is called", async () => {
    const { form, input } = createForm();
    const onReset = vi.fn();
    listenToFormReset(input, onReset)();
    form.reset();
    await Promise.resolve();
    await Promise.resolve();
    expect(onReset).not.toHaveBeenCalled();
  });

  it("does nothing for a control outside a form", () => {
    const input = document.createElement("input");
    const onReset = vi.fn();
    expect(() => listenToFormReset(input, onReset)()).not.toThrow();
    expect(onReset).not.toHaveBeenCalled();
  });
});
