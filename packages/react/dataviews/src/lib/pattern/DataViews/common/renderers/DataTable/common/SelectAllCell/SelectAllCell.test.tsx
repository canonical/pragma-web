/**
 * The select-all cell, mounted on its own in a header row: a checkbox over
 * the displayed rows that adds and removes exactly those, leaving a
 * selection made elsewhere alone, and the geometry it attaches to.
 */

import { createMachineProvider } from "@canonical/dataviews-core/testing";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { createFakeChannel } from "../../../../../../../../../testing/index.js";
import SelectAllCell from "./SelectAllCell.js";
import type { SelectAllCellProps } from "./types.js";

/** The table's header row, as it draws it. */
const HeaderRow = ({ children }: { readonly children: ReactNode }) => (
  <table>
    <thead>
      <tr>{children}</tr>
    </thead>
  </table>
);

/** The cell over these displayed rows, its geometry a spy. */
const mount = (
  displayed: readonly string[],
  props: Partial<SelectAllCellProps> = {},
) => {
  const { provider } = createMachineProvider();
  const release = vi.fn();
  const reserve = vi.fn((_cell: HTMLTableCellElement) => release);
  const view = render(
    <HeaderRow>
      <SelectAllCell
        visit={provider.store.visit}
        ids={createFakeChannel(displayed)}
        reserve={reserve}
        {...props}
      />
    </HeaderRow>,
  );
  return { ...view, provider, reserve, release };
};

const getCheckbox = (): HTMLInputElement =>
  screen.getByRole<HTMLInputElement>("checkbox", {
    name: "Select all displayed items",
  });

describe("SelectAllCell", () => {
  it("is a column header holding the checkbox", () => {
    mount(["m-1"]);
    expect(screen.getByRole("columnheader")).toContainElement(getCheckbox());
  });

  it("is unchecked while none of the displayed rows is selected", () => {
    mount(["m-1", "m-2"]);
    expect(getCheckbox().checked).toBe(false);
    expect(getCheckbox().indeterminate).toBe(false);
  });

  it("is mixed while some of the displayed rows are selected", () => {
    const { provider } = mount(["m-1", "m-2"]);
    fireEvent.click(getCheckbox());
    act(() => {
      provider.store.visit.selection.remove(["m-2"]);
    });
    expect(getCheckbox().indeterminate).toBe(true);
  });

  it("adds the displayed rows and keeps a selection made elsewhere", () => {
    const { provider } = mount(["m-1", "m-2"]);
    act(() => {
      provider.store.visit.selection.add(["m-9"]);
    });
    fireEvent.click(getCheckbox());
    expect(getCheckbox().checked).toBe(true);
    expect([...provider.store.visit.state.get().selection.ids].sort()).toEqual([
      "m-1",
      "m-2",
      "m-9",
    ]);
  });

  it("removes only the displayed rows once they are all selected", () => {
    const { provider } = mount(["m-1"]);
    act(() => {
      provider.store.visit.selection.add(["m-1", "m-9"]);
    });
    fireEvent.click(getCheckbox());
    expect([...provider.store.visit.state.get().selection.ids]).toEqual([
      "m-9",
    ]);
  });

  it("attaches itself to the table's geometry, and lets go on unmount", () => {
    const { reserve, release, unmount } = mount(["m-1"]);
    expect(reserve).toHaveBeenCalledWith(screen.getByRole("columnheader"));
    unmount();
    expect(release).toHaveBeenCalledTimes(1);
  });

  it("carries the class named for its own part", () => {
    mount(["m-1"]);
    expect(screen.getByRole("columnheader")).toHaveClass(
      "ds",
      "data-table-select-all-cell",
    );
  });

  it("takes the native props of its root, merging the class name", () => {
    mount(["m-1"], { className: "extra", title: "From the table" });
    const root = screen.getByRole("columnheader");
    expect(root).toHaveClass("ds", "data-table-select-all-cell", "extra");
    expect(root).toHaveAttribute("title", "From the table");
  });
});
