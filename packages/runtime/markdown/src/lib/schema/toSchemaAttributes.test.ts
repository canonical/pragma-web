import { describe, expect, it } from "vitest";
import toSchemaAttributes from "./toSchemaAttributes.js";

describe("toSchemaAttributes", () => {
  it("lists a free or URL property by name and an allow-list with its values", () => {
    expect(
      toSchemaAttributes({
        a: { href: "url", title: true, className: ["x", /^y-/] },
      }),
    ).toEqual({ a: ["href", "title", ["className", "x", /^y-/]] });
  });
});
