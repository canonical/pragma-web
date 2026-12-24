import { describe, expect, it } from "vitest";
import { createCollection } from "../collection/index.js";
import assertColumnsOver from "./assertColumnsOver.js";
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

  it("puts what a binding adds on the one list, before it freezes it", () => {
    const Content = (): string => "a cell";
    const columns = declareColumns(machines, [{ field: "name" }], { Content });
    const added: () => string = columns.Content;
    expect(added).toBe(Content);
    expect(Object.isFrozen(columns)).toBe(true);
    expect(Object.keys(columns)).toEqual(["0"]);
    expect(() => assertColumnsOver(columns, machines, "Table")).not.toThrow();
    // @ts-expect-error a list has what was added, and nothing else
    expect(columns.Header).toBeUndefined();
  });

  it("throws for an addition named as a member every list has", () => {
    expect(() =>
      declareColumns(machines, [{ field: "name" }], { length: 2 }),
    ).toThrow('adds "length" to its list');
    expect(() =>
      declareColumns(machines, [{ field: "name" }], { map: null }),
    ).toThrow('adds "map" to its list');
  });

  it("throws for an addition named as a place in the list, taken or not", () => {
    expect(() =>
      declareColumns(machines, [{ field: "name" }], { 0: "first" }),
    ).toThrow('adds "0" to its list, where a column goes');
    expect(() =>
      declareColumns(machines, [{ field: "name" }], { 5: "past the end" }),
    ).toThrow('adds "5" to its list, where a column goes');
  });

  it("throws for an addition the list would leave out", () => {
    const mark = Symbol("mark");
    class Parts {
      readonly Content = (): string => "a cell";
      draw(): string {
        return this.Content();
      }
    }
    expect(() =>
      declareColumns(machines, [{ field: "name" }], { [mark]: true }),
    ).toThrow("adds Symbol(mark) to its list, which takes names alone");
    expect(() =>
      declareColumns(machines, [{ field: "name" }], new Parts()),
    ).toThrow("adds what a plain object holds");
    expect(() =>
      declareColumns(
        machines,
        [{ field: "name" }],
        Object.create({ Content: null }),
      ),
    ).toThrow("adds what a plain object holds");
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
