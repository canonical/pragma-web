import { describe, expect, it } from "vitest";
import listFrameNames from "./listFrameNames.js";

describe("listFrameNames", () => {
  it("takes names as they are", () => {
    expect(listFrameNames(["board.1", "C1"])).toEqual(["board.1", "C1"]);
  });
  it("takes the id and the code of each object", () => {
    expect(
      listFrameNames([{ id: "board.1", code: "C1" }, { id: "board.2" }]),
    ).toEqual(["board.1", "C1", "board.2"]);
  });
  it("skips what names nothing", () => {
    expect(listFrameNames([null, 4, { id: "" }, { code: 7 }])).toEqual([]);
  });
  it("is empty for what is not a list", () => {
    expect(listFrameNames({ frames: [] })).toEqual([]);
  });
});
