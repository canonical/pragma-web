import { describe, expect, it } from "vitest";
import {
  SERVER_BACKED_COLUMNS,
  SERVER_BACKED_COLUMNS_CODE,
  SERVER_BACKED_DECLARATIONS,
  SERVER_BACKED_RENDER_CODE,
} from "./constants.js";

describe("constants", () => {
  describe("SERVER_BACKED_COLUMNS", () => {
    it("declares the five sortable columns the Show code text spells", () => {
      expect(SERVER_BACKED_COLUMNS.map(({ id }) => id)).toEqual([
        "name",
        "status",
        "cores",
        "region",
        "owner",
      ]);
      expect(SERVER_BACKED_COLUMNS.map(({ id }) => id)).toEqual(
        SERVER_BACKED_DECLARATIONS.map(({ field }) => field),
      );
      expect(SERVER_BACKED_COLUMNS.every(({ sortable }) => sortable)).toBe(
        true,
      );
    });
  });

  describe("SERVER_BACKED_COLUMNS_CODE", () => {
    it("spells the columns the server-backed screen renders", () => {
      expect(SERVER_BACKED_COLUMNS_CODE).toBe(`const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", sortable: true },
    { field: "status", sortable: true },
    { field: "cores", sortable: true },
    { field: "region", sortable: true },
    { field: "owner", sortable: true },
  ],
});`);
    });
  });

  describe("SERVER_BACKED_RENDER_CODE", () => {
    it("spells the composition the server-backed screen renders", () => {
      expect(SERVER_BACKED_RENDER_CODE).toBe(`<DataViews provider={provider}>
  <DataViewsSearch label="Search machines" />
  <DataViewsFilters />
  <DataViewsTable
    columns={columns}
    label="Machines"
    getRowLabel={nameMachine}
    footer={<DataViewsPagination sizes={[5, 10]} />}
  />
</DataViews>`);
    });
  });
});
