import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import { readRangeBound } from "../clauses/index.js";
import presentRange from "./presentRange.js";

describe("presentRange", () => {
  const { scope, listClauses } = createQueryBarParts(
    "cores__gte=1&cores__lte=3",
  );
  const [range] = listClauses();
  if (range?.kind !== "range") throw new Error("the bounds make a range");
  const words = scope.readWords();

  it("shows both bounds", () => {
    expect(presentRange(range, null, null, words)).toMatchObject({
      label: "cores at least 1 and at most 3",
      parts: [
        { id: "cores__range:field" },
        { id: "cores__range:lower", spoken: "at least 1" },
        { id: "cores__range:upper", spoken: "at most 3" },
      ],
      entry: null,
    });
  });

  it("puts the entry in the open bound's place", () => {
    for (const [index, bound] of ["lower", "upper"].entries()) {
      const predicate = index === 0 ? range.lower : range.upper;
      const draft = readRangeBound(range, index === 0 ? 0 : 1, predicate);
      const open = { draft, part: "value", typed: "", invalid: null } as const;
      const { parts, entry } = presentRange(range, open, null, words);
      expect(entry?.position).toBe(index + 1);
      expect(parts.map(({ id }) => id)).not.toContain(`cores__range:${bound}`);
    }
  });
});
