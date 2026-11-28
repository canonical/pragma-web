import { describe, expect, it } from "vitest";
import planReset from "./planReset.js";

describe("planReset", () => {
  it("reads a bare reset as everything", () => {
    expect(planReset(undefined)).toEqual({
      bare: true,
      query: true,
      preferences: [{ path: "preferences", scope: undefined }],
      scopes: undefined,
    });
    expect(planReset({ to: { query: "" } }).bare).toBe(true);
  });

  it("reads one path, or several, with each preference's scope", () => {
    expect(planReset({ at: "query" })).toEqual({
      bare: false,
      query: true,
      preferences: [],
      scopes: [],
    });
    expect(
      planReset({ at: ["preferences.table.t", "preferences.table.u.order.x"] }),
    ).toEqual({
      bare: false,
      query: false,
      preferences: [
        { path: "preferences.table.t", scope: "table.t" },
        { path: "preferences.table.u.order.x", scope: "table.u.order.x" },
      ],
      scopes: ["table.t", "table.u.order.x"],
    });
  });

  it("collapses a path another covers or repeats", () => {
    expect(
      planReset({
        at: [
          "query",
          "preferences.table.t.width.a",
          "preferences.table.t",
          "preferences.table.t",
          "preferences.table.u.width.a",
          "preferences.table.u.width.a.b",
        ],
      }).preferences.map(({ path }) => path),
    ).toEqual([
      "preferences.table.t",
      "preferences.table.u.width.a",
      "preferences.table.u.width.a.b",
    ]);
    expect(
      planReset({ at: ["preferences.table", "preferences"] }),
    ).toMatchObject({
      preferences: [{ path: "preferences", scope: undefined }],
      scopes: undefined,
    });
  });

  it("throws on a path naming no preference namespace", () => {
    expect(() => planReset(JSON.parse('{"at":"preferences.cards"}'))).toThrow(
      TypeError,
    );
  });
});
