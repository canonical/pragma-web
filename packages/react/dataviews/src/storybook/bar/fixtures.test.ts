import { describe, expect, it } from "vitest";
import { BAR_COLUMNS, POOLED_COLUMNS } from "./fixtures.js";

const IDS = ["hostname", "status", "memory", "tags", "owner", "deployed"];

describe("fixtures", () => {
  describe("BAR_COLUMNS", () => {
    it("names the bar machines' columns", () => {
      expect(BAR_COLUMNS.map(({ id }) => id)).toEqual(IDS);
    });
  });

  describe("POOLED_COLUMNS", () => {
    it("names the same columns over the pooled machines", () => {
      expect(POOLED_COLUMNS.map(({ id }) => id)).toEqual(IDS);
    });
  });
});
