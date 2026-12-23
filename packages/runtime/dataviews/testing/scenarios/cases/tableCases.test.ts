import { describe, expect, it } from "vitest";
import { createScenarioStage } from "../runner/index.js";
import {
  RECORD_CASES,
  SELECTION_CASES,
  SETTINGS_CASES,
  TABLE_CASES,
} from "./tableCases.js";

describe("tableCases", () => {
  it.each([
    ...RECORD_CASES,
    ...SELECTION_CASES,
    ...SETTINGS_CASES,
    ...TABLE_CASES,
  ])(
    "$id starts over its own records, with what its part takes",
    ({ given, part }) => {
      expect(part).not.toBe("");
      expect(given.parts.length).toBeGreaterThan(0);
      expect(() => createScenarioStage(given)).not.toThrow();
    },
  );
});
