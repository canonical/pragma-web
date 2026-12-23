import { describe, expect, it } from "vitest";
import { listDisplayEntries } from "../display/index.js";
import layOutRows from "./layOutRows.js";

const entries = listDisplayEntries({
  rowIds: ["a", "b", "c", "d", "e", "f"],
  status: null,
});

describe("layOutRows", () => {
  it("has no rows for no runs", () => {
    expect(layOutRows({ runs: [], after: 0 }, entries)).toEqual({
      rows: [],
      before: 0,
      after: 0,
    });
  });

  it("lists every run's rows, with the space between two on the later one's first", () => {
    const { rows, before, after } = layOutRows(
      {
        runs: [
          { start: 1, end: 2, before: 10 },
          { start: 3, end: 5, before: 20 },
        ],
        after: 30,
      },
      entries,
    );
    expect(rows.map(({ entry, gap }) => [entry.id, gap])).toEqual([
      ["record:b", 0],
      ["record:d", 20],
      ["record:e", 0],
    ]);
    expect({ before, after }).toEqual({ before: 10, after: 30 });
  });
});
