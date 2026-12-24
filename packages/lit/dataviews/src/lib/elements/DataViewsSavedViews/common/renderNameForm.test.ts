import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderNameForm from "./renderNameForm.js";

const draw = (refusal: string | null = null) => {
  const onAnswer = vi.fn();
  const onRename = vi.fn();
  const dialog = drawTemplate(
    renderNameForm({
      dialog: {
        id: "save-as",
        open: true,
        title: "Save as a new view",
        submit: "Save",
        submitId: "save-as:submit",
        name: "Mine",
        refusal,
      },
      nameLabel: "Name",
      cancel: "Cancel",
      pending: false,
      onRename,
      onAnswer,
      onClose: vi.fn(),
    }),
  ).querySelector("dialog");
  const input = dialog?.querySelector("input");
  if (dialog == null || input == null) throw new Error("expected the dialog");
  return { dialog, input, onAnswer, onRename };
};

describe("renderNameForm", () => {
  it("asks for a name that is required and holds more than spaces", () => {
    const { dialog, input } = draw();

    expect(dialog.getAttribute("aria-label")).toBe("Save as a new view");
    expect(dialog.querySelector("label")?.htmlFor).toBe(input.id);
    expect(input.value).toBe("Mine");
    expect(input.required).toBe(true);
    expect(new RegExp(`^(?:${input.pattern})$`).test("   ")).toBe(false);
    expect(input.hasAttribute("aria-describedby")).toBe(false);
  });

  it("tells of each edit, and of an answer in place of a submission", () => {
    const { dialog, input, onAnswer, onRename } = draw();
    const submitted = new Event("submit", { cancelable: true });

    input.value = "Ours";
    input.dispatchEvent(new Event("input"));
    dialog.querySelector("form")?.dispatchEvent(submitted);

    expect(onRename).toHaveBeenCalledWith("Ours");
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(submitted.defaultPrevented).toBe(true);
  });

  it("shows a refusal beside the input, which the submit button asks about again", () => {
    const { dialog, input } = draw("A view is already called Mine");
    input.setCustomValidity("refused");

    dialog.querySelector<HTMLButtonElement>("button[type=submit]")?.click();

    expect(
      dialog.querySelector(`#${input.getAttribute("aria-describedby")}`)
        ?.textContent,
    ).toBe("A view is already called Mine");
    expect(input.validity.customError).toBe(false);
  });
});
