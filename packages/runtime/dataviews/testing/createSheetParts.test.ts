import { describe, expect, it } from "vitest";
import createSheetParts from "./createSheetParts.js";

describe("createSheetParts", () => {
  it("opens a sheet at a query, and walks a step at a time", () => {
    const { listFilter, walkTo, readList, said } =
      createSheetParts("cores__gte=1");
    expect(listFilter()).toEqual(["cores gte 1"]);
    walkTo("status");
    expect(readList().step).toBe("operator");
    expect(said).toHaveLength(2);
  });

  it("reads as the server sends it until it is observed", () => {
    const { read, stop } = createSheetParts("status=ready", {
      isObserved: false,
    });
    expect(read().clearHref).toBe("/m?page=1&size=50");
    expect(stop).not.toThrow();
  });

  it("fails rather than skip a step, or an option, that is not there", () => {
    const { walkTo, readList, readInput } = createSheetParts();
    expect(readList).toThrow("the step has no list");
    expect(() => walkTo("gone")).toThrow('no option "gone"');
    expect(readInput).toThrow("the step has no input");
  });
});
