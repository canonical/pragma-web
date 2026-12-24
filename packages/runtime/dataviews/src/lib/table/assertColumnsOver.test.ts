import { describe, expect, it } from "vitest";
import { readId } from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import assertColumnsOver from "./assertColumnsOver.js";
import declareColumns from "./declareColumns.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "name", kind: "text" },
    { field: "cores", kind: "number" },
  ],
});
const images = createCollection({
  identify: readId,
  fields: [{ field: "name", kind: "text" }],
});

describe("assertColumnsOver", () => {
  it("takes columns declared over the renderer's collection", () => {
    const columns = declareColumns(machines, [{ field: "name" }]);
    expect(() => assertColumnsOver(columns, machines, "Table")).not.toThrow();
  });

  it("throws for another collection's, naming it by its fields", () => {
    const columns = declareColumns(machines, [{ field: "name" }]);
    expect(() => assertColumnsOver(columns, images, "Table")).toThrow(
      'Table was given columns declared over another collection, of fields "name", "cores"',
    );
  });

  it.each([
    ["a list written by hand", [{ id: "name" }]],
    ["a copy of a declared list", [...declareColumns(images, [])]],
    ["what is no list", 5],
    ["nothing", undefined],
  ])("throws for %s, naming the part", (_, columns) => {
    expect(() => assertColumnsOver(columns, images, "Table")).toThrow(
      "Table was given columns that createColumns did not make",
    );
  });
});
