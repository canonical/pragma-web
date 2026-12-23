import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import NameForm from "./NameForm.js";
import type { NameFormProps } from "./types.js";

/** A form's own props, over the given ones. */
const buildProps = (changes: Partial<NameFormProps> = {}): NameFormProps => ({
  label: "Save as a new view",
  submit: "Save view",
  submitId: "submit-save-as",
  nameLabel: "Name",
  cancel: "Cancel",
  name: "Failed",
  refusal: null,
  open: true,
  pending: false,
  onRename: vi.fn(),
  onAnswer: vi.fn(),
  ...changes,
});

/** Open the one dialog rendered, as its command does. */
const openDialog = (): HTMLDialogElement => {
  const dialog = document.querySelector("dialog");
  if (dialog === null) {
    throw new Error("expected a dialog");
  }
  act(() => {
    dialog.showModal();
  });
  return dialog;
};

describe("NameForm", () => {
  it("is a named dialog and form that takes the focus on its input", () => {
    render(<NameForm {...buildProps()} />);
    openDialog();
    expect(
      screen.getByRole("dialog", { name: "Save as a new view" }),
    ).toHaveClass("ds", "data-views-saved-views-name-form");
    expect(
      screen.getByRole("form", { name: "Save as a new view" }),
    ).toBeInTheDocument();
    const input = screen.getByRole("textbox", { name: "Name" });
    expect(input).toHaveValue("Failed");
    expect(input).toHaveFocus();
    expect(input).toBeRequired();
  });

  it("tells each edit of the name, and that it was submitted", () => {
    const onRename = vi.fn();
    const onAnswer = vi.fn();
    render(<NameForm {...buildProps({ onRename, onAnswer })} />);
    openDialog();
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
      target: { value: "Busy" },
    });
    expect(onRename).toHaveBeenCalledExactlyOnceWith("Busy");
    fireEvent.click(screen.getByRole("button", { name: "Save view" }));
    expect(onAnswer).toHaveBeenCalledOnce();
  });

  it("shows a refusal as the input's validity, taking the focus back, until it is gone", () => {
    const { rerender } = render(<NameForm {...buildProps()} />);
    openDialog();
    const input = screen.getByRole("textbox", { name: "Name" });
    screen.getByRole("button", { name: "Cancel" }).focus();
    rerender(<NameForm {...buildProps({ refusal: "Taken" })} />);
    expect(input).toHaveAccessibleDescription("Taken");
    expect(input).toBeInvalid();
    expect(input).toHaveFocus();
    rerender(<NameForm {...buildProps()} />);
    expect(input).not.toHaveAttribute("aria-describedby");
    expect(input).toBeValid();
  });

  it("can be submitted again as it was refused", () => {
    const onAnswer = vi.fn();
    render(<NameForm {...buildProps({ refusal: "Taken", onAnswer })} />);
    openDialog();
    fireEvent.click(screen.getByRole("button", { name: "Save view" }));
    expect(onAnswer).toHaveBeenCalledOnce();
  });

  it("closes on Cancel, on Escape, and once it is no longer open", () => {
    const { rerender } = render(<NameForm {...buildProps()} />);
    const dialog = openDialog();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(dialog.open).toBe(false);
    openDialog();
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Name" }), {
      key: "Escape",
    });
    expect(dialog.open).toBe(false);
    openDialog();
    rerender(<NameForm {...buildProps({ open: false })} />);
    expect(dialog.open).toBe(false);
  });

  it("disables the submit while pending", () => {
    render(<NameForm {...buildProps({ pending: true })} />);
    openDialog();
    expect(screen.getByRole("button", { name: "Save view" })).toBeDisabled();
  });

  it("refuses a name of only spaces natively", () => {
    render(<NameForm {...buildProps({ name: "   " })} />);
    openDialog();
    const input = screen.getByRole<HTMLInputElement>("textbox", {
      name: "Name",
    });
    expect(input).toBeInvalid();
    expect(input.validity.patternMismatch).toBe(true);
  });

  it("takes its dialog's native props", () => {
    render(<NameForm {...buildProps()} id="names" className="extra" />);
    const dialog = document.querySelector("dialog");
    expect(dialog).toHaveAttribute("id", "names");
    expect(dialog).toHaveClass(
      "ds",
      "data-views-saved-views-name-form",
      "extra",
    );
  });
});
