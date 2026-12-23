import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import readOpeningText from "./readOpeningText.js";

describe("readOpeningText", () => {
  it("opens a typed value with what it holds, and a list with nothing", () => {
    const { scope, readDraft } = createQueryBarParts("cores__gte=2");
    const [draft, words] = [readDraft(), scope.readWords()];
    expect(readOpeningText(draft, "value", words)).toBe("2");
    expect(readOpeningText(draft, "operator", words)).toBe("");
    expect(readOpeningText({ ...draft, operands: [] }, "value", words)).toBe(
      "",
    );
    const status = { ...draft, field: "status", operands: ["failed"] };
    expect(readOpeningText(status, "value", words)).toBe("");
  });
});
