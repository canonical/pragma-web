import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ASSETS_DIRECTORY, GLYPHS_DIRECTORY } from "./constants.js";

describe("constants", () => {
  it("point at the ds-assets icons", () => {
    expect(existsSync(join(ASSETS_DIRECTORY, "user.svg"))).toBe(true);
  });

  it("point at the glyphs directory", () => {
    expect(existsSync(join(GLYPHS_DIRECTORY, "UserIcon.tsx"))).toBe(true);
  });
});
