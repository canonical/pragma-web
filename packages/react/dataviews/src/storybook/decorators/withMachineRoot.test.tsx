import { machineCollection } from "@canonical/dataviews-core/testing";
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderDecorated } from "../../../testing/index.js";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import {
  DataViewsSearch,
  DataViewsTable,
} from "../../lib/pattern/DataViews/index.js";
import withMachineRoot from "./withMachineRoot.js";

describe("withMachineRoot", () => {
  it("renders the story inside a root over the machines", async () => {
    renderDecorated(withMachineRoot(), () => (
      <DataViewsTable
        id="t"
        columns={createColumns({
          collection: machineCollection,
          columns: [{ field: "name", header: "Host" }],
        })}
        label="Machines"
      />
    ));
    expect(screen.getByRole("table", { name: "Machines" })).toBeInTheDocument();
    expect(
      await screen.findByRole("cell", { name: "alder.example.com" }),
    ).toBeInTheDocument();
  });

  it("speaks the story's messages arg", () => {
    renderDecorated(withMachineRoot(), () => <DataViewsSearch />, {
      messages: { search: "Chercher" },
    });
    expect(
      screen.getByRole("searchbox", { name: "Chercher" }),
    ).toBeInTheDocument();
  });

  it("builds the provider from the config, once", () => {
    const prepare = vi.fn();
    renderDecorated(withMachineRoot({ prepare }));
    expect(prepare).toHaveBeenCalledTimes(1);
    expect(prepare).toHaveBeenCalledWith(
      expect.objectContaining({ collection: machineCollection }),
    );
  });
});
