import { describe, expect, it } from "vitest";
import { GROUP_ID } from "./constants.js";

describe("GROUP_ID", () => {
  it("is no control's id, which holds its field and a colon", () => {
    expect(GROUP_ID).not.toContain(":");
  });
});
