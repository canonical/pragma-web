import {
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import { machines } from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFacetedFleet } from "../../../../../../../testing/index.js";
import { createColumns } from "../DataTable/index.js";
import ScopedDataChartWithTable from "./ScopedDataChartWithTable.js";

describe("ScopedDataChartWithTable", () => {
  it("gives the chart and the table the names it is handed", () => {
    render(
      <ScopedDataChartWithTable
        provider={createFacetedFleet()}
        chartProps={{ type: "bar", field: "status" }}
        tableProps={{
          columns: createColumns({
            collection: machines,
            columns: [{ field: "name" }],
          }),
          label: "Machines",
        }}
        messages={resolveMessages()}
        names={resolveLabels(machines, {
          fields: { status: "State", name: "Host name" },
        })}
      />,
    );
    expect(screen.getByRole("figure", { name: "State" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Table" }));
    expect(
      screen.getByRole("columnheader", { name: /Host name/ }),
    ).toBeInTheDocument();
  });
});
