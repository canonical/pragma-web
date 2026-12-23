import { describe, expect, it } from "vitest";
import { createScenarioStage } from "../runner/index.js";
import {
  FILTER_CASES,
  PAGINATION_CASES,
  SAVED_VIEW_CASES,
  SEARCH_CASES,
  SORT_PANEL_CASES,
} from "./controlCases.js";

describe("controlCases", () => {
  it.each([
    ...FILTER_CASES,
    ...PAGINATION_CASES,
    ...SAVED_VIEW_CASES,
    ...SEARCH_CASES,
    ...SORT_PANEL_CASES,
  ])(
    "$id starts over its own records, with what its part takes",
    ({ given, part }) => {
      expect(part).not.toBe("");
      expect(given.parts.length).toBeGreaterThan(0);
      expect(() => createScenarioStage(given)).not.toThrow();
    },
  );
});
