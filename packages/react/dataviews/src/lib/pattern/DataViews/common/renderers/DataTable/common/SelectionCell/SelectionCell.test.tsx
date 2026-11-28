/**
 * One row's selection cell, mounted on its own in a row: a checkbox named
 * after the record, backed by the provider's selection.
 */
import {
  createRowScopes,
  type RowChannels,
  readProviderHost,
} from "@canonical/dataviews-core/bindings";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { userEvent } from "storybook/test";
import { describe, expect, it, onTestFinished } from "vitest";
import {
  buildMachine,
  createMachineProvider,
  deliverRows,
  type Machine,
} from "../../../../../../../../../testing/index.js";
import SelectionCell from "./SelectionCell.js";
import type { SelectionCellProps } from "./types.js";

/** A body row, as the table draws it. */
const BodyRow = ({ children }: { readonly children: ReactNode }) => (
  <table>
    <tbody>
      <tr>{children}</tr>
    </tbody>
  </table>
);

/** The cell over one delivered machine, named by its name. */
const mount = (props: Partial<SelectionCellProps<Machine>> = {}) => {
  const { provider } = createMachineProvider();
  const host = readProviderHost(provider);
  host.complete(host.refresh(), deliverRows([buildMachine("m-1", "alpha")]));
  const scopes = createRowScopes({
    rows: provider.rows,
    selection: provider.selection,
    fields: ["name"],
  });
  onTestFinished(scopes.observe());
  // Current while the registry holds these very channels, as the table asks.
  const isCurrent = (channels: RowChannels<Machine>): boolean =>
    scopes.ids.get().includes(channels.id) &&
    scopes.readRow(channels.id) === channels;
  const view = render(
    <BodyRow>
      <SelectionCell
        provider={provider}
        channels={scopes.readRow("m-1")}
        selected={false}
        getRowLabel={(row) => row.name}
        isCurrent={isCurrent}
        {...props}
      />
    </BodyRow>,
  );
  return { ...view, provider, host };
};

describe("SelectionCell", () => {
  it("is a cell holding a checkbox named after the record", () => {
    mount();
    expect(screen.getByRole("cell")).toContainElement(
      screen.getByRole("checkbox", { name: "Select alpha" }),
    );
  });

  it("shows whether the row is selected", () => {
    mount({ selected: true });
    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("toggles the row's identity in the provider's selection", () => {
    const { provider } = mount();
    fireEvent.click(screen.getByRole("checkbox"));
    expect([...provider.selection.state.get().ids]).toEqual(["m-1"]);
  });

  it("takes no click once the model has dropped its row", () => {
    const { provider, host } = mount();
    host.complete(host.refresh(), deliverRows([buildMachine("m-2", "beta")]));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select alpha" }));
    expect([...provider.selection.state.get().ids]).toEqual([]);
  });

  it("takes no Space once the model has dropped its row", async () => {
    const { provider, host } = mount();
    host.complete(host.refresh(), deliverRows([buildMachine("m-2", "beta")]));
    screen.getByRole("checkbox", { name: "Select alpha" }).focus();
    await userEvent.keyboard(" ");
    expect([...provider.selection.state.get().ids]).toEqual([]);
  });

  it("toggles its row on Space while the model holds it", async () => {
    const { provider } = mount();
    screen.getByRole("checkbox", { name: "Select alpha" }).focus();
    await userEvent.keyboard(" ");
    expect([...provider.selection.state.get().ids]).toEqual(["m-1"]);
  });

  it("carries the class named for its own part", () => {
    mount();
    expect(screen.getByRole("cell")).toHaveClass(
      "ds",
      "data-table-selection-cell",
    );
  });

  it("takes the native props of its root, merging the class name", () => {
    mount({ className: "extra", title: "From the table" });
    const root = screen.getByRole("cell");
    expect(root).toHaveClass("ds", "data-table-selection-cell", "extra");
    expect(root).toHaveAttribute("title", "From the table");
  });
});
