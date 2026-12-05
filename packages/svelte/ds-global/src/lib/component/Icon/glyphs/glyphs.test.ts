import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import generateIcons, {
  formatComponentName,
  GLYPHS_DIRECTORY,
  renderIconComponent,
} from "../../../../../scripts/generateIcons.js";

describe("generated icon components", () => {
  it("match what the generator produces from the icon files", () => {
    for (const [file, source] of generateIcons()) {
      expect(readFileSync(join(GLYPHS_DIRECTORY, file), "utf8"), file).toBe(
        source,
      );
    }
  });

  it("leave no stale component behind", () => {
    const generated = new Set(generateIcons().keys());
    const onDisk = readdirSync(GLYPHS_DIRECTORY).filter(
      (file) => !file.includes(".test."),
    );
    expect(onDisk.sort()).toEqual([...generated].sort());
  });
});

describe("generateIcons", () => {
  it("names a component after its icon", () => {
    expect(formatComponentName("arrow-down")).toBe("ArrowDownIcon");
  });

  it("rejects a file without an svg root", () => {
    expect(() => renderIconComponent("broken", "<g></g>")).toThrow(
      "broken.svg has no <svg> root.",
    );
  });

  it("rejects a file with another viewBox", () => {
    expect(() =>
      renderIconComponent(
        "wide",
        '<svg viewBox="0 0 24 24"><g id="wide"></g></svg>',
      ),
    ).toThrow("wide.svg must use a 0 0 16 16 viewBox.");
  });
});
