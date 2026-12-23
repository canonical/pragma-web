import { describe, expect, it } from "vitest";
import { readId } from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import { declareCapabilities } from "../source/index.js";
import listFilters from "./listFilters.js";
import type { QuickFiltersConfig } from "./types.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "ready"] },
    { field: "name", kind: "text" },
  ],
});

/** The arrangement each field takes. */
const listArrangements = (fields: QuickFiltersConfig["fields"]) =>
  listFilters(
    fields,
    machines.schema,
    declareCapabilities(machines, { filter: { status: ["isAny"] } }),
  ).map(({ definition, arrangement }) => [definition.field, arrangement]);

describe("listFilters", () => {
  it("gives each field the arrangement asked for, or the one it takes", () => {
    expect(listArrangements(["name", "status"])).toEqual([
      ["name", "button"],
      ["status", "words"],
    ]);
    expect(
      listArrangements([{ field: "status", arrangement: "button" }]),
    ).toEqual([["status", "button"]]);
  });

  it("refuses a field it cannot show", () => {
    expect(() => listArrangements(["nope"])).toThrow(
      'DataViewsQueryBar: the schema has no field "nope"',
    );
    expect(() => listArrangements(["name", "name"])).toThrow(
      'DataViewsQueryBar: the quick filter "name" is listed twice',
    );
    expect(() =>
      listArrangements([{ field: "name", arrangement: "words" }]),
    ).toThrow('"name"');
  });
});
