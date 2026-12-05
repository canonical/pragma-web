import { afterEach, describe, expect, it, vi } from "vitest";
import supportsAnchorPositioning from "./supportsAnchorPositioning.js";

describe("supportsAnchorPositioning", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("is true when anchored queries and anchor scopes are supported", () => {
    const supports = vi.spyOn(CSS, "supports").mockReturnValue(true);
    expect(supportsAnchorPositioning()).toBe(true);
    expect(supports).toHaveBeenCalledWith("container-type", "anchored");
    expect(supports).toHaveBeenCalledWith("anchor-scope", "all");
  });

  it("is false when anchored queries are not supported", () => {
    vi.spyOn(CSS, "supports").mockImplementation(
      (property) => property !== "container-type",
    );
    expect(supportsAnchorPositioning()).toBe(false);
  });

  it("is false when anchor scopes are not supported", () => {
    vi.spyOn(CSS, "supports").mockImplementation(
      (property) => property !== "anchor-scope",
    );
    expect(supportsAnchorPositioning()).toBe(false);
  });

  it("is false without the CSS namespace", () => {
    vi.stubGlobal("CSS", undefined);
    expect(supportsAnchorPositioning()).toBe(false);
  });
});
