import { describe, expect, it } from "vitest";
import createQueryBarParts from "./createQueryBarParts.js";

describe("createQueryBarParts", () => {
  it("opens the pieces at a query, over one scope", () => {
    const parts = createQueryBarParts("name__contains=a");
    expect(parts.listFilter()).toEqual(["name contains a"]);
    expect(parts.readDraft()).toMatchObject({
      origin: { id: "name__contains__0" },
      operands: ["a"],
    });
    parts.chips.remove("name__contains__0");
    expect(parts.view.listClauses()).toEqual([]);
    expect(parts.said).toEqual(["Removed name contains a. 2 items."]);
  });

  it("throws where no filter comes first", () => {
    expect(() => createQueryBarParts().readDraft()).toThrow("no filter");
    expect(() => createQueryBarParts("q=a").readDraft()).toThrow("no filter");
  });
});
