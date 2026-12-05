import { describe, expect, it } from "vitest";
import kitFormUtils from "./kitFormUtils.js";

describe("kitFormUtils", () => {
  it("loads the functions of SvelteKit's form module", () => {
    expect(kitFormUtils.create_field_proxy).toBeTypeOf("function");
    expect(kitFormUtils.deep_set).toBeTypeOf("function");
    expect(kitFormUtils.flatten_issues).toBeTypeOf("function");
    expect(kitFormUtils.normalize_issue).toBeTypeOf("function");
  });
});
