import type { QueryIssue } from "@canonical/dataviews-core/bindings";
import { describe, expect, it } from "vitest";
import dropRefusedParams from "./dropRefusedParams.js";

/** A refused filter on status, a refused search and a refused ordering. */
const refused: readonly QueryIssue[] = [
  {
    parameter: "status__isNone",
    field: "status",
    code: "unknown-field",
    reason: "no",
  },
  { parameter: "q", field: null, code: "invalid", reason: "no" },
  { parameter: "sort", field: null, code: "invalid", reason: "no" },
];

describe("dropRefusedParams", () => {
  it("drops each narrowing refusal's parameter, keeping the path and the kept names", () => {
    const href = "/machines?status__isNone=melted&q=a&sort=x&page=1&size=50";
    expect(dropRefusedParams(href, refused, ["q"])).toBe(
      "/machines?q=a&sort=x&page=1&size=50",
    );
    expect(dropRefusedParams(href, refused, [])).toBe(
      "/machines?sort=x&page=1&size=50",
    );
  });

  it("keeps the rest of the adapter's spelling: no path, a hash, no parameters", () => {
    expect(
      dropRefusedParams("?status__isNone=melted&page=1", refused, []),
    ).toBe("?page=1");
    expect(dropRefusedParams("/#/machines?q=a&page=1#top", refused, [])).toBe(
      "/#/machines?page=1#top",
    );
    expect(
      dropRefusedParams("https://example.com/m?q=a#top", refused, []),
    ).toBe("https://example.com/m#top");
    expect(dropRefusedParams("/machines", refused, [])).toBe("/machines");
  });

  it("keeps null, where the adapter spells no URLs", () => {
    expect(dropRefusedParams(null, refused, [])).toBeNull();
  });
});
