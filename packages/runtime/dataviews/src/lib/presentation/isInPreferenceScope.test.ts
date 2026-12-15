import { describe, expect, it } from "vitest";
import isInPreferenceScope from "./isInPreferenceScope.js";

describe("isInPreferenceScope", () => {
  it("matches every key with no scopes, and a key any scope holds", () => {
    expect(isInPreferenceScope("cards.size", undefined)).toBe(true);
    expect(isInPreferenceScope("table.u.order", ["table.t", "table.u"])).toBe(
      true,
    );
    expect(isInPreferenceScope("table.v.order", ["table.t", "table.u"])).toBe(
      false,
    );
  });

  it("matches a namespace's keys up to its dot", () => {
    expect(isInPreferenceScope("table.t.order", ["table"])).toBe(true);
    expect(isInPreferenceScope("tables.t.order", ["table"])).toBe(false);
  });

  it("matches a table's keys and not a table whose id it prefixes", () => {
    expect(isInPreferenceScope("table.t.width.name", ["table.t"])).toBe(true);
    expect(isInPreferenceScope("table.tt.order", ["table.t"])).toBe(false);
  });

  it("matches a key exactly, never a longer key it prefixes", () => {
    expect(
      isInPreferenceScope("table.t.width.owner", ["table.t.width.owner"]),
    ).toBe(true);
    expect(
      isInPreferenceScope("table.t.width.owner.name", ["table.t.width.owner"]),
    ).toBe(false);
  });
});
