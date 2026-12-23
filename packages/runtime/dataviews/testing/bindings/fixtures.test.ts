/**
 * The shared fixtures every suite builds from: each one means what its name
 * says, and the tables are complete, so a suite that reads one is not misled.
 */

import { describe, expect, it } from "vitest";
import { resolveMessages } from "../../src/lib/bindings/index.js";
import {
  COUNTED_EXACTLY,
  FACET_CASES,
  FACET_RECORDS,
  MESSAGE_MARK,
  MESSAGE_SAMPLES,
  OPERATOR_CASES,
  OPERATOR_RECORDS,
} from "./fixtures.js";

describe("fixtures", () => {
  describe("COUNTED_EXACTLY", () => {
    it("counts exactly", () => {
      expect(COUNTED_EXACTLY.matched).toBe("exact");
    });
  });

  describe("the operator and facet tables", () => {
    it("each look through records of distinct identity", () => {
      for (const records of [OPERATOR_RECORDS, FACET_RECORDS]) {
        expect(new Set(records.map(({ id }) => id)).size).toBe(records.length);
      }
      expect(OPERATOR_CASES.length).toBeGreaterThan(0);
      expect(FACET_CASES.length).toBeGreaterThan(0);
    });
  });

  /** The English record every sample is checked against. */
  const ENGLISH = resolveMessages();

  describe("MESSAGE_SAMPLES", () => {
    it("has samples for every message, and arguments only for worded ones", () => {
      expect(Object.keys(MESSAGE_SAMPLES).sort()).toEqual(
        Object.keys(ENGLISH).sort(),
      );
      for (const [key, samples] of Object.entries(MESSAGE_SAMPLES)) {
        const message = ENGLISH[key as keyof typeof ENGLISH];
        expect(samples === null).toBe(typeof message === "string");
      }
    });

    it("marks what a message is handed with a character no message says", () => {
      expect(JSON.stringify(ENGLISH)).not.toContain(MESSAGE_MARK);
    });
  });
});
