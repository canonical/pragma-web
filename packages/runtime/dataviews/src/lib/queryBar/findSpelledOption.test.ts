import { describe, expect, it } from "vitest";
import type { QueryBarOption } from "../clauses/index.js";
import findSpelledOption from "./findSpelledOption.js";

describe("findSpelledOption", () => {
  const option = (id: string, label: string): QueryBarOption => ({
    id,
    label,
    choice: { kind: "value", operand: id },
  });

  it("finds an option by its label first, then by its value", () => {
    const [first, second] = [option("up", "Down"), option("down", "Up")];
    const options = [first, second];
    expect(findSpelledOption(options, " up ")).toBe(second);
    expect(findSpelledOption([option("x9", "Ninth"), first], "X9")?.id).toBe(
      "x9",
    );
    expect(findSpelledOption(options, "u")).toBeUndefined();
  });
});
