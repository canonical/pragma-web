import { afterEach, describe, expect, it, vi } from "vitest";
import supportsAnchorPositioning from "./supportsAnchorPositioning.js";

/** Stands in for the CSS namespace, supporting all but one property. */
const stubSupports = (unsupported?: string) => {
  const supports = vi.fn((property: string) => property !== unsupported);
  vi.stubGlobal("CSS", { supports });
  return supports;
};

describe("supportsAnchorPositioning", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is true when anchored queries and anchor scopes are supported", () => {
    const supports = stubSupports();
    expect(supportsAnchorPositioning()).toBe(true);
    expect(supports).toHaveBeenCalledWith("container-type", "anchored");
    expect(supports).toHaveBeenCalledWith("anchor-scope", "all");
  });

  it("is false when anchored queries are not supported", () => {
    stubSupports("container-type");
    expect(supportsAnchorPositioning()).toBe(false);
  });

  it("is false when anchor scopes are not supported", () => {
    stubSupports("anchor-scope");
    expect(supportsAnchorPositioning()).toBe(false);
  });

  it("is false without the CSS namespace", () => {
    vi.stubGlobal("CSS", undefined);
    expect(supportsAnchorPositioning()).toBe(false);
  });
});
