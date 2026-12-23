import { createMachineProvider } from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DataViews from "../../../../../Provider.js";
import SummaryButton from "./SummaryButton.js";
import type { SummaryButtonProps } from "./types.js";

/** The button beside the dialog it shows. */
function Harness({
  applied = 0,
  ...props
}: Omit<SummaryButtonProps, "applied" | "sheetId"> & {
  readonly applied?: number;
}): React.ReactElement {
  const [{ provider }] = useState(createMachineProvider);
  return (
    <DataViews provider={provider}>
      <SummaryButton {...props} applied={applied} sheetId="sheet" />
      <dialog id="sheet">
        <button type="button">Inside</button>
      </dialog>
    </DataViews>
  );
}

/**
 * Make the page a browser that runs no invoker command: the shared dialog
 * stand-in leaves a click whose default is prevented alone, so a button's
 * `commandfor` does nothing but what its own handler does.
 *
 * @returns A function that brings invoker commands back.
 */
const withoutInvokers = (): (() => void) => {
  const prevent = (event: Event): void => {
    if (
      event.target instanceof Element &&
      event.target.closest("button[commandfor]") !== null
    ) {
      event.preventDefault();
    }
  };
  document.addEventListener("click", prevent, true);
  return () => document.removeEventListener("click", prevent, true);
};

describe("SummaryButton", () => {
  let uninstall: () => void = () => {};

  afterEach(() => {
    uninstall();
  });

  it("reads Filters alone while none applies", () => {
    render(<Harness onShow={() => {}} />);
    const button = screen.getByRole("button", { name: "Filters" });
    expect(button).toHaveAttribute("commandfor", "sheet");
    expect(button).toHaveAttribute("command", "show-modal");
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveClass(
      "ds",
      "button",
      "secondary",
      "data-views-query-bar-summary-button",
    );
  });

  it("names the count its Badge shows", () => {
    const { rerender } = render(<Harness onShow={() => {}} applied={1} />);
    expect(
      screen.getByRole("button", { name: "Filters, 1 applied" }),
    ).toBeInTheDocument();
    rerender(<Harness onShow={() => {}} applied={2} className="summary" />);
    const button = screen.getByRole("button", { name: "Filters, 2 applied" });
    expect(button).toHaveClass("summary");
    expect(button.querySelector(".ds.badge")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("calls onShow, then shows the sheet, on a click", () => {
    uninstall = withoutInvokers();
    const onShow = vi.fn();
    const onClick = vi.fn();
    const { container } = render(<Harness onShow={onShow} onClick={onClick} />);
    const dialog = container.querySelector("dialog") as HTMLDialogElement;
    onShow.mockImplementation(() => {
      expect(dialog.open).toBe(false);
    });
    const summary = screen.getByRole("button", { name: "Filters" });
    fireEvent.click(summary);
    expect(onClick).toHaveBeenCalledOnce();
    expect(onShow).toHaveBeenCalledOnce();
    expect(dialog.open).toBe(true);
    // Focused by its own click, it takes focus back as the sheet closes.
    dialog.close();
    expect(summary).toHaveFocus();
  });
});
