import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import readContradictionId from "./readContradictionId.js";

describe("readContradictionId", () => {
  it("names a contradiction by its field and its kind", () => {
    const { scope } = createQueryBarParts("cores__gte=3&cores__lte=1");
    expect(scope.listContradictions().map(readContradictionId)).toEqual([
      "cores__crossed-bounds",
    ]);
  });
});
