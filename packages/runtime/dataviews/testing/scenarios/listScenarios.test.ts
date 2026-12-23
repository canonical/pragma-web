import { describe, expect, it } from "vitest";
import listScenarios from "./listScenarios.js";
import createStandInPage from "./runner/createStandInPage.js";

describe("listScenarios", () => {
  it("lists every scenario once, under an id of its own", () => {
    const ids = listScenarios().map(({ id }) => id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("lists the scenarios of the named parts alone", () => {
    const parts = listScenarios(["Search", "SortPanel"]).map(
      ({ part }) => part,
    );
    expect(new Set(parts)).toEqual(new Set(["Search", "SortPanel"]));
    expect(listScenarios([])).toEqual([]);
  });

  it("refuses a part no scenario is about", () => {
    expect(() => listScenarios(["Table", "Chart"])).toThrow(
      'no scenario of "Chart"',
    );
  });

  it("runs a scenario over the page it is given", async () => {
    const [first] = listScenarios(["SortPanel"]);
    await expect(first?.run(() => createStandInPage().driver)).rejects.toThrow(
      'missing ["button","Remove",{"description":"status, ascending"}]',
    );
  });
});
