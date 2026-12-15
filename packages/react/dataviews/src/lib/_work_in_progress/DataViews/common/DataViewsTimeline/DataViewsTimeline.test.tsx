import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ACTIVITY_MAPPING,
  ACTIVITY_PAGE,
} from "../../../../../../testing/activities.js";
import createActivityProvider from "../../../../../../testing/createActivityProvider.js";
import silenceRenderErrors from "../../../../../../testing/silenceRenderErrors.js";
import DataViewsTable from "../../../../pattern/DataViews/common/renderers/DataViewsTable/DataViewsTable.js";
import DataViews from "../../../../pattern/DataViews/Provider.js";
import DataViewsTimeline from "./DataViewsTimeline.js";

describe("DataViewsTimeline", () => {
  it("renders the enclosing root's records as events, sharing its selection", () => {
    const { provider } = createActivityProvider({ rows: ACTIVITY_PAGE });
    render(
      <DataViews
        provider={provider}
        messages={{ selectRow: (name) => `Pick ${name}` }}
      >
        <DataViewsTimeline
          mapping={ACTIVITY_MAPPING}
          label="Activity"
          selectable
        />
        <DataViewsTable
          columns={[{ id: "summary", header: "Summary" }]}
          label="Activity table"
          selectable
          getRowLabel={(row) => String(row["summary"])}
        />
      </DataViews>,
    );
    const region = screen.getByRole("region", { name: "Activity" });
    expect(within(region).getAllByRole("listitem")).toHaveLength(5);
    const [onEvent, inTable] = screen.getAllByRole("checkbox", {
      name: "Pick push a-4",
    });
    fireEvent.click(onEvent as HTMLElement);
    expect(inTable).toBeChecked();
  });

  it("throws outside a DataViews root, naming the part", () => {
    silenceRenderErrors();
    expect(() =>
      render(<DataViewsTimeline mapping={ACTIVITY_MAPPING} label="Activity" />),
    ).toThrow("DataViewsTimeline must be used inside a DataViews root");
  });
});
