import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import readClauseStop from "./readClauseStop.js";

describe("readClauseStop", () => {
  it("stops on the entry, the first part, or a refused one's removal", () => {
    const { view, clause, readDraft } = createQueryBarParts(
      "name__contains=a&status=melted",
    );
    const listStops = () => view.listClauses().map(readClauseStop);
    expect(listStops()).toEqual([
      "name__contains__0:field",
      "refused__status:remove",
    ]);
    clause.openPart(readDraft(), "value");
    expect(listStops().at(0)).toBe("name__contains__0:entry");
  });
});
