import { machines } from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  createFacetedFleet,
  silenceRenderErrors,
} from "../../../../../../../testing/index.js";
import DataViews from "../../../Provider.js";
import { createColumns } from "../DataTable/index.js";
import DataChartWithTable from "./ConnectedDataChartWithTable.js";

const chartProps = {
  type: "bar",
  field: "status",
  label: "Machines by status",
} as const;
const tableProps = {
  columns: createColumns({
    collection: machines,
    columns: [{ field: "name", header: "Host" }],
  }),
  label: "Machines",
} as const;

describe("DataViews DataChartWithTable", () => {
  it("draws the enclosing root's chart, with the table a press away", () => {
    render(
      <DataViews provider={createFacetedFleet()}>
        <DataChartWithTable chartProps={chartProps} tableProps={tableProps} />
      </DataViews>,
    );
    expect(
      screen.getByRole("figure", { name: "Machines by status" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Table", pressed: false }),
    ).toBeInTheDocument();
  });

  it("names the chart and the table's data by the root's labels", () => {
    render(
      <DataViews
        provider={createFacetedFleet()}
        labels={{ fields: { status: "State", name: "Host name" } }}
      >
        <DataChartWithTable
          chartProps={{ type: "bar", field: "status" }}
          tableProps={{
            columns: createColumns({
              collection: machines,
              columns: [{ field: "name" }],
            }),
            label: "Machines",
          }}
        />
      </DataViews>,
    );
    expect(screen.getByRole("figure", { name: "State" })).toBeInTheDocument();
  });

  it("names each table row from a record typed by its columns", () => {
    render(
      <DataViews provider={createFacetedFleet({ count: 1 })}>
        <DataChartWithTable
          chartProps={chartProps}
          tableProps={{
            columns: createColumns({
              collection: machines,
              columns: [{ field: "name", header: "Name" }],
            }),
            label: "Machines",
            selectable: true,
            getRowLabel: (row) => `${row.name}, ${row.cores} cores`,
          }}
        />
      </DataViews>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Table" }));
    expect(
      screen.getByRole("checkbox", { name: /^Select \S+, \d+ cores$/ }),
    ).toBeInTheDocument();
  });

  it("throws outside a DataViews root, naming the part", () => {
    silenceRenderErrors();
    expect(() =>
      render(
        <DataChartWithTable chartProps={chartProps} tableProps={tableProps} />,
      ),
    ).toThrow(
      "DataViews.DataChartWithTable must be used inside a DataViews root",
    );
  });
});
