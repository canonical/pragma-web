import { describe, expect, it } from "vitest";
import { createScenarioStage } from "../runner/index.js";
import {
  BAR_CLAUSE_CASES,
  BAR_FOCUS_CASES,
  BAR_NARROW_CASES,
  BAR_QUICK_CASES,
  BAR_STATE_CASES,
} from "./queryBarCases.js";

describe("queryBarCases", () => {
  it.each([
    ...BAR_CLAUSE_CASES,
    ...BAR_FOCUS_CASES,
    ...BAR_NARROW_CASES,
    ...BAR_QUICK_CASES,
    ...BAR_STATE_CASES,
  ])(
    "$id starts over its own records, with what its part takes",
    ({ given, part }) => {
      expect(part).not.toBe("");
      expect(given.parts.length).toBeGreaterThan(0);
      expect(() => createScenarioStage(given)).not.toThrow();
    },
  );

  it("offers presets that resolve when chosen, and one that never may be", () => {
    const presets = BAR_CLAUSE_CASES.flatMap(({ given }) =>
      given.parts.flatMap((part) => Object.values(Object(part["presets"]))),
    ).flat();
    const [chosen, never, ...dates] = presets.map((preset) => Object(preset));
    expect(never.resolve).toThrow("never chosen");
    expect([chosen, ...dates].map((preset) => preset.resolve())).toEqual([
      { operator: "isAny", operands: ["broken"] },
      { operator: "gte", operands: ["2026-02-01"] },
      { operator: "gte", operands: ["2026-03-01"] },
    ]);
  });
});
