import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import readStopItem from "./readStopItem.js";

describe("readStopItem", () => {
  it("stops on a clause, or on a refused one's removal", () => {
    const { listClauses } = createQueryBarParts("q=a&status=melted");
    expect(listClauses().map(readStopItem)).toEqual([
      "search",
      "refused__status:remove",
    ]);
  });
});
