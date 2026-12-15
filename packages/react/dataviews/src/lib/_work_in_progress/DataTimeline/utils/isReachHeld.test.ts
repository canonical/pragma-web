import { describe, expect, it } from "vitest";
import type { TimelineReach } from "../types.js";
import isReachHeld from "./isReachHeld.js";

const reach = (overrides: Partial<TimelineReach> = {}): TimelineReach => ({
  current: true,
  more: true,
  total: { kind: "exact", value: 12 },
  ...overrides,
});

describe("isReachHeld", () => {
  it("holds what the rows said while the rows on screen answer no query", () => {
    expect(isReachHeld(reach(), reach({ current: false, more: false }))).toBe(
      true,
    );
  });

  it("holds a reach the current rows say again", () => {
    expect(isReachHeld(reach(), reach())).toBe(true);
    const unknown = reach({ total: { kind: "unknown" } });
    expect(isReachHeld(unknown, unknown)).toBe(true);
  });

  it("takes what the current rows say once it differs", () => {
    expect(isReachHeld(reach(), reach({ more: false }))).toBe(false);
    expect(
      isReachHeld(reach(), reach({ total: { kind: "exact", value: 13 } })),
    ).toBe(false);
    expect(isReachHeld(reach(), reach({ total: { kind: "unknown" } }))).toBe(
      false,
    );
    expect(isReachHeld(reach({ total: { kind: "unknown" } }), reach())).toBe(
      false,
    );
    expect(isReachHeld(reach({ current: false }), reach())).toBe(false);
  });
});
