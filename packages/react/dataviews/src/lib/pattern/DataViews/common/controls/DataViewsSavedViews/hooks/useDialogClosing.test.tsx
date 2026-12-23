import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import useDialogClosing from "./useDialogClosing.js";

/** A dialog the hook closes, opened as the platform would. */
const Asking = ({ open }: { readonly open: boolean }) => (
  <dialog ref={useDialogClosing(open)} aria-label="Name" />
);

describe("useDialogClosing", () => {
  it("closes the dialog once it should not stand open", () => {
    const { rerender } = render(<Asking open />);
    const dialog = screen.getByLabelText<HTMLDialogElement>("Name");
    dialog.showModal();
    rerender(<Asking open />);
    expect(dialog.open).toBe(true);
    rerender(<Asking open={false} />);
    expect(dialog.open).toBe(false);
  });
});
