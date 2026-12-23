import {
  buildMachine,
  createMachineProvider,
  machines,
} from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { silenceRenderErrors } from "../../../../../../testing/index.js";
import { createColumns } from "../../../../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import {
  DataViews,
  DataViewsTable,
} from "../../../../../lib/pattern/DataViews/index.js";
import ConnectedRecordList from "./ConnectedRecordList.js";

describe("ConnectedRecordList", () => {
  it("lists the enclosing root's rows, sharing its selection", () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha"), buildMachine("m-2", "beta")],
    });
    render(
      <DataViews provider={provider}>
        <ConnectedRecordList
          collection={machines}
          label="Machines"
          nameRecord={(record) => record.name}
          selectable
        />
        <DataViewsTable
          id="t"
          columns={createColumns({
            collection: machines,
            columns: [{ field: "name", header: "Name" }],
          })}
          label="Machine table"
          selectable
          getRowLabel={(row) => row.name}
        />
      </DataViews>,
    );
    const list = within(screen.getByRole("region", { name: "Machines" }));
    fireEvent.click(list.getByRole("checkbox", { name: "Select beta" }));
    const table = within(screen.getByRole("table", { name: "Machine table" }));
    expect(table.getByRole("checkbox", { name: "Select beta" })).toBeChecked();
    expect(provider.store.visit.state.get().selection.ids.has("m-2")).toBe(
      true,
    );
  });

  it("throws outside a DataViews root", () => {
    silenceRenderErrors();
    expect(() =>
      render(
        <ConnectedRecordList
          collection={machines}
          label="Machines"
          nameRecord={(record) => record.name}
        />,
      ),
    ).toThrow("useDataViews must be used inside a DataViews root");
  });
});
