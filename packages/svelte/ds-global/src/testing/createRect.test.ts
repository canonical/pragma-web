import { describe, expect, it } from "vitest";
import createRect from "./createRect.js";

describe("createRect", () => {
  it("derives the edges and the origin from the box", () => {
    const rect = createRect(10, 20, 30, 40);
    expect(rect).toMatchObject({
      left: 10,
      top: 20,
      width: 30,
      height: 40,
      right: 40,
      bottom: 60,
      x: 10,
      y: 20,
    });
    expect(rect.toJSON()).toEqual({});
  });
});
