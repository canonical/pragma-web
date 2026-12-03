import { describe, expect, it } from "vitest";
import createRect from "../../../../testing/createRect.js";
import fitsInWindow from "./fitsInWindow.js";

describe("fitsInWindow", () => {
  const bounds = { top: 0, left: 0, right: 200, bottom: 200 };
  const popup = createRect(0, 0, 50, 50);

  it("accepts a position inside the bounds", () => {
    expect(fitsInWindow({ top: 10, left: 10 }, popup, bounds)).toBe(true);
  });

  it.each([
    [{ top: -1, left: 10 }],
    [{ top: 10, left: -1 }],
    [{ top: 151, left: 10 }],
    [{ top: 10, left: 151 }],
  ])("rejects a position past an edge (%o)", (position) => {
    expect(fitsInWindow(position, popup, bounds)).toBe(false);
  });
});
