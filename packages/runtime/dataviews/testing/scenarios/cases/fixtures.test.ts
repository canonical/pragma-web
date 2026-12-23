/** The shared records and pages mean what their names say. */
import { describe, expect, it } from "vitest";
import {
  FLEET,
  HOSTS,
  JOBS,
  LABELLED_JOBS,
  MACHINE_COLUMNS,
  MACHINES,
  POOLS,
  SHAPES,
  WORKLOADS,
  ZONES,
} from "./fixtures.js";

const ALL = {
  FLEET,
  HOSTS,
  JOBS,
  LABELLED_JOBS,
  MACHINES,
  POOLS,
  SHAPES,
  WORKLOADS,
  ZONES,
};

describe("fixtures", () => {
  it.each(Object.entries(ALL))(
    "%s identifies each record, and calls it one",
    (_, { collection, rows }) => {
      const ids = rows.map(collection.identify);
      expect(new Set(ids).size).toBe(rows.length);
      expect(collection.noun?.singular).toBe("record");
    },
  );

  it("fails every third machine of the fleet", () => {
    expect(FLEET.rows).toHaveLength(130);
    expect(FLEET.rows.at(2)).toEqual({
      id: "m-003",
      name: "host-003",
      status: "failed",
      cores: 3,
    });
    expect(FLEET.rows.at(3)).toMatchObject({ status: "running" });
  });

  it("gives the choices of a zone to the source, and twelve to a pool", () => {
    expect(ZONES.collection.schema.findField("zone")).not.toHaveProperty(
      "options",
    );
    expect(POOLS.collection.schema.findField("pool")).toHaveProperty(
      "options.length",
      12,
    );
  });

  it("tells a workload's type by its field", () => {
    expect(WORKLOADS.collection.types).toEqual({
      field: "type",
      names: ["container", "vm"],
    });
  });

  it("draws a column for each of a machine's fields", () => {
    expect(MACHINE_COLUMNS.map(({ id }) => id)).toEqual(
      MACHINES.collection.schema.fieldNames,
    );
  });
});
