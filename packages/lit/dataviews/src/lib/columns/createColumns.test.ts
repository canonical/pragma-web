import { assertColumnsOver } from "@canonical/dataviews-core/bindings";
import {
  machineCollection,
  workloadCollection,
} from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";
import createColumns from "./createColumns.js";

describe("createColumns", () => {
  it("returns the columns in order, each with its id, on a list no one can change", () => {
    const columns = createColumns({
      collection: machineCollection,
      columns: [{ field: "name" }, { field: "status", id: "state" }],
    });

    expect(columns.map(({ id }) => id)).toEqual(["name", "state"]);
    expect(Object.isFrozen(columns)).toBe(true);
  });

  it("is the list a table over the same collection takes, and no other collection's", () => {
    const columns = createColumns({
      collection: machineCollection,
      columns: [{ field: "name" }],
    });

    expect(() =>
      assertColumnsOver(columns, machineCollection, "a table"),
    ).not.toThrow();
    expect(() =>
      assertColumnsOver(columns, workloadCollection, "a table"),
    ).toThrow();
    expect(() =>
      assertColumnsOver([...columns], machineCollection, "a table"),
    ).toThrow();
  });

  it("throws where two columns share an id", () => {
    expect(() =>
      createColumns({
        collection: machineCollection,
        columns: [{ field: "name" }, { field: "name" }],
      }),
    ).toThrow();
  });
});
