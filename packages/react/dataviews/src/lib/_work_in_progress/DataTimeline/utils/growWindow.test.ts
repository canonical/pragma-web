import { describe, expect, it } from "vitest";
import growWindow from "./growWindow.js";

describe("growWindow", () => {
  it("grows the window by one step from the first event, dropping the cursor", () => {
    expect(
      growWindow({ page: 2, size: 6, cursor: "next", collapsed: [] }, 4),
    ).toEqual({ page: 1, size: 16, cursor: null, collapsed: [] });
  });
});
