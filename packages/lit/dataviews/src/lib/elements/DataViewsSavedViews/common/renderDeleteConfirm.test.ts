import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderDeleteConfirm from "./renderDeleteConfirm.js";

const draw = (pending = false) => {
  const onAnswer = vi.fn();
  const onClose = vi.fn();
  const dialog = drawTemplate(
    renderDeleteConfirm({
      dialog: {
        id: "remove",
        open: true,
        title: "Delete “Mine”?",
        submit: "Delete",
      },
      cancel: "Cancel",
      pending,
      onAnswer,
      onClose,
    }),
  ).querySelector("dialog");
  if (dialog === null) throw new Error("expected the dialog");
  return { dialog, onAnswer, onClose };
};

describe("renderDeleteConfirm", () => {
  it("asks the question that names the view, with Cancel first", () => {
    const { dialog } = draw();
    const [cancel, remove] = dialog.querySelectorAll("button");

    expect(dialog.id).toBe("remove");
    expect(
      dialog.querySelector(`#${dialog.getAttribute("aria-labelledby")}`)
        ?.textContent,
    ).toBe("Delete “Mine”?");
    expect(cancel?.textContent?.trim()).toBe("Cancel");
    expect(cancel?.getAttribute("commandfor")).toBe("remove");
    expect(cancel?.getAttribute("command")).toBe("close");
    expect(remove?.textContent?.trim()).toBe("Delete");
    expect(remove?.classList.contains("destructive")).toBe(true);
  });

  it("tells of an answer and of a close, and takes no answer while one is pending", () => {
    const { dialog, onAnswer, onClose } = draw();

    dialog.querySelectorAll("button")[1]?.click();
    dialog.dispatchEvent(new Event("close"));

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(draw(true).dialog.querySelectorAll("button")[1]?.disabled).toBe(
      true,
    );
  });
});
