import { describe, expect, it } from "vitest";
import { createCollection } from "../collection/index.js";
import declareColumns from "./declareColumns.js";

const machines = createCollection({
  identify: ({ id }: { readonly id: string; readonly name: string }) => id,
  fields: [
    { field: "name", kind: "text" },
    { field: "cores", kind: "number" },
  ],
});

describe("declareColumns", () => {
  it("names a column by its field, or by an id of its own", () => {
    const columns = declareColumns(machines, [
      { field: "name", rowHeader: true },
      { field: "name", id: "host" },
      { id: "links", hideable: false },
    ]);
    expect(columns.map(({ id }) => id)).toEqual(["name", "host", "links"]);
  });

  it("keeps every member a binding adds, less those given as undefined", () => {
    const cell = () => "busy";
    const [column] = declareColumns(machines, [
      { field: "cores", header: "Cores", cell, sizing: undefined },
    ]);
    expect(column).toStrictEqual({
      field: "cores",
      id: "cores",
      header: "Cores",
      cell,
    });
  });

  it("freezes the list and each column, never the caller's own", () => {
    const given = { field: "name" } as const;
    const columns = declareColumns(machines, [given]);
    expect(Object.isFrozen(columns)).toBe(true);
    expect(Object.isFrozen(columns.at(0))).toBe(true);
    expect(Object.isFrozen(given)).toBe(false);
  });

  it("throws for an id two columns share", () => {
    expect(() =>
      declareColumns(machines, [{ field: "name" }, { id: "name" }]),
    ).toThrow('two columns "name"');
  });

  it("throws for an extra column named as a field", () => {
    expect(() => declareColumns(machines, [{ id: "cores" }])).toThrow(
      'an extra column "cores", a field of the collection',
    );
  });

  it("throws for two row headers, naming both", () => {
    expect(() =>
      declareColumns(machines, [
        { field: "name", rowHeader: true },
        { field: "cores", rowHeader: true },
      ]),
    ).toThrow('columns "name" and "cores" each head the row');
  });

  it("refuses a field the collection does not declare, and a nameless column", () => {
    expect(() =>
      // @ts-expect-error a column needs a field or an id of its own
      declareColumns(machines, [{ hideable: false }]),
    ).toThrow("a column has a field or an id");
    // @ts-expect-error a field the collection does not declare
    expect(declareColumns(machines, [{ field: "colour" }])).toHaveLength(1);
  });
});
