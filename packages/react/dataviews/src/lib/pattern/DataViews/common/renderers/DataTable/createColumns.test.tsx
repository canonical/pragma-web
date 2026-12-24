import {
  createArraySource,
  createCollection,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import { assertColumnsOver } from "@canonical/dataviews-core/bindings";
import {
  buildMachine,
  createMachineProvider,
  machines,
} from "@canonical/dataviews-core/testing";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, onTestFinished } from "vitest";
import { createWorkloadProvider } from "../../../../../../../testing/index.js";
import { DataViewsTable } from "../DataViewsTable/index.js";
import createColumns from "./createColumns.js";

describe("createColumns", () => {
  describe("each column", () => {
    it("takes its field as its id unless given one", () => {
      const columns = createColumns({
        collection: machines,
        columns: [
          { field: "name", header: "Name" },
          { field: "cores", id: "power", header: "Power" },
        ],
      });
      expect(columns).toEqual([
        { field: "name", id: "name", header: "Name" },
        { field: "cores", id: "power", header: "Power" },
      ]);
    });

    it("keeps the members it is given, and no others", () => {
      const [column] = createColumns({
        collection: machines,
        columns: [
          {
            field: "cores",
            header: "Cores",
            sizing: { kind: "fixed", px: 80 },
            hideable: false,
            sortable: true,
            resizable: true,
          },
        ],
      });
      expect(column).toEqual({
        field: "cores",
        id: "cores",
        header: "Cores",
        sizing: { kind: "fixed", px: 80 },
        hideable: false,
        sortable: true,
        resizable: true,
      });
    });

    it("hands a column's own content its field's value at its type", () => {
      const { provider } = createMachineProvider({
        rows: [buildMachine("m-1", "alpha")],
      });
      onTestFinished(provider.observe());
      const columns = createColumns({
        collection: machines,
        columns: [
          {
            field: "cores",
            header: "Threads",
            cell: ({ value, record }) => `${value * 2} for ${record.name}`,
          },
        ],
      });
      render(
        <DataViewsTable provider={provider} columns={columns} label="Fleet" />,
      );
      expect(screen.getByRole("cell")).toHaveTextContent("8 for alpha");
    });

    it("hands a scoped field's content no value where the field does not apply", () => {
      const { provider } = createWorkloadProvider();
      onTestFinished(provider.observe());
      const columns = createColumns({
        collection: provider.collection,
        columns: [
          {
            field: "cores",
            header: "Cores",
            cell: ({ value }) =>
              value === undefined ? "idle" : value.toFixed(1),
          },
        ],
      });
      render(
        <DataViewsTable provider={provider} columns={columns} label="Fleet" />,
      );
      expect(
        screen.getAllByRole("cell").map((cell) => cell.textContent),
      ).toEqual(["idle", "4.0"]);
    });

    it("hands a key read through an index signature no value where a record lacks it", () => {
      const pods = createCollection({
        identify: (pod: { id: string; labels: Record<string, string> }) =>
          pod.id,
        fields: [{ field: "labels.team", kind: "text" }],
      });
      const provider = createDataViewsProvider({
        collection: pods,
        source: createArraySource({
          rows: [
            { id: "a", labels: { team: "core" } },
            { id: "b", labels: {} },
          ],
          collection: pods,
        }),
      });
      onTestFinished(provider.observe());
      const columns = createColumns({
        collection: pods,
        columns: [
          {
            field: "labels.team",
            header: "Team",
            cell: ({ value }) =>
              value === undefined ? "unowned" : value.toUpperCase(),
          },
        ],
      });
      render(
        <DataViewsTable provider={provider} columns={columns} label="Pods" />,
      );
      expect(
        screen.getAllByRole("cell").map((cell) => cell.textContent),
      ).toEqual(["CORE", "unowned"]);
    });

    it("takes a column over no field, handed its record and no value", () => {
      const { provider } = createMachineProvider({
        rows: [buildMachine("m-1", "alpha")],
      });
      onTestFinished(provider.observe());
      const columns = createColumns({
        collection: machines,
        columns: [
          {
            // The record holds "m-1" under this id, which is no field.
            id: "id",
            header: "Actions",
            cell: ({ value, record }) => {
              const none: undefined = value;
              return `Restart ${record.name}, of ${String(none)}`;
            },
          },
        ],
      });
      expect(columns.at(0)).not.toHaveProperty("field");
      render(
        <DataViewsTable provider={provider} columns={columns} label="Fleet" />,
      );
      expect(screen.getByRole("cell")).toHaveTextContent(
        "Restart alpha, of undefined",
      );
    });

    it("throws for two columns sharing an id", () => {
      expect(() =>
        createColumns({
          collection: machines,
          columns: [
            { field: "name", header: "Name" },
            { field: "name", header: "Host" },
          ],
        }),
      ).toThrow(
        'createColumns names two columns "name"; give the second an id of its own',
      );
    });

    it("throws for an extra column whose id names a field", () => {
      expect(() =>
        createColumns({
          collection: machines,
          columns: [{ id: "cores", header: "Load", cell: () => "busy" }],
        }),
      ).toThrow(
        'createColumns names an extra column "cores", a field of the collection; give it the field or another id',
      );
    });
  });

  describe("the list", () => {
    it("is frozen, as is each column", () => {
      const columns = createColumns({
        collection: machines,
        columns: [{ field: "name", header: "Name" }],
      });
      expect(Object.isFrozen(columns)).toBe(true);
      expect(Object.isFrozen(columns.at(0))).toBe(true);
    });

    it("is registered against its collection", () => {
      const columns = createColumns({
        collection: machines,
        columns: [{ field: "name", header: "Name" }],
      });
      expect(() => assertColumnsOver(columns, machines, "Table")).not.toThrow();
      const { collection } = createWorkloadProvider().provider;
      expect(() => assertColumnsOver(columns, collection, "Table")).toThrow(
        "declared over another collection",
      );
    });
  });
});
