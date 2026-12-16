import { describe, expect, it } from "vitest";
import spellPath from "./spellPath.js";

describe("spellPath", () => {
  it("joins the parameters to the path, and leaves it clean without any", () => {
    expect(spellPath("/machines", new URLSearchParams("q=a&q=b"))).toBe(
      "/machines?q=a&q=b",
    );
    expect(spellPath("/machines", new URLSearchParams())).toBe("/machines");
  });
});
