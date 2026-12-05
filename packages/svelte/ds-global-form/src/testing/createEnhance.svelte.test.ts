import type { ActionResult } from "@sveltejs/kit";
import { afterEach, describe, expect, it, vi } from "vitest";
import createEnhance from "./createEnhance.js";

/** Appends a form with one text input holding `value` by default. */
function createForm(value = "ada"): HTMLFormElement {
  const form = document.body.appendChild(document.createElement("form"));
  const input = form.appendChild(document.createElement("input"));
  input.name = "email";
  input.defaultValue = value;
  return form;
}

const success: ActionResult = { type: "success", status: 200, data: { ok: 1 } };

afterEach(() => {
  document.body.replaceChildren();
});

describe("createEnhance", () => {
  it("stops the post, answers it and resets the form after a success", async () => {
    const apply = vi.fn();
    const { enhance, posts, applied } = createEnhance(() => success, apply);
    const form = createForm();
    const input = form.elements.namedItem("email") as HTMLInputElement;
    enhance(form);
    input.value = "grace";
    form.requestSubmit();
    await expect.poll(() => applied).toEqual([{ ok: 1 }]);
    expect(posts).toEqual([{ email: "grace" }]);
    expect(apply).toHaveBeenCalledWith({ ok: 1 });
    expect(input.value).toBe("ada");
  });

  it("keeps the values when the callback updates without a reset", async () => {
    const { enhance, applied } = createEnhance(() => success);
    const form = createForm();
    const input = form.elements.namedItem("email") as HTMLInputElement;
    enhance(form, () => async ({ update }) => {
      await update({ reset: false });
    });
    input.value = "grace";
    form.requestSubmit();
    await expect.poll(() => applied.length).toBe(1);
    expect(input.value).toBe("grace");
  });

  it("answers a failure with its data and a redirect with none", async () => {
    let result: ActionResult = {
      type: "failure",
      status: 400,
      data: { errors: { email: "Taken" } },
    };
    const { enhance, applied } = createEnhance(() => result);
    const form = createForm();
    enhance(form);
    form.requestSubmit();
    await expect.poll(() => applied.length).toBe(1);
    result = { type: "redirect", status: 303, location: "/" };
    form.requestSubmit();
    await expect.poll(() => applied.length).toBe(2);
    expect(applied).toEqual([{ errors: { email: "Taken" } }, undefined]);
  });

  it("stops listening when destroyed", () => {
    const { enhance, posts } = createEnhance(() => success);
    const form = createForm();
    form.addEventListener("submit", (event) => event.preventDefault());
    enhance(form).destroy();
    form.requestSubmit();
    expect(posts).toEqual([]);
  });
});
