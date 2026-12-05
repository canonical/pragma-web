import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GLYPHS_DIRECTORY } from "./constants.js";
import renderIconFiles from "./renderIconFiles.js";

describe("renderIconFiles", () => {
  it("matches the checked-in icon components", () => {
    for (const [file, source] of renderIconFiles()) {
      expect(readFileSync(join(GLYPHS_DIRECTORY, file), "utf8"), file).toBe(
        source,
      );
    }
  });

  it("leaves no stale component behind", () => {
    const generated = new Set(renderIconFiles().keys());
    const onDisk = readdirSync(GLYPHS_DIRECTORY).filter(
      (file) => !/\.tests?\./.test(file),
    );
    expect(onDisk.sort()).toEqual([...generated].sort());
  });
});
