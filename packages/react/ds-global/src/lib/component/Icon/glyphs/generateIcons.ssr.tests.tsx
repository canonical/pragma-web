import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import generateIcons, {
  GLYPHS_DIRECTORY,
  renderIconComponent,
  toComponentName,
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
      (file) => !/\.tests?\./.test(file),
    );
    expect(onDisk.sort()).toEqual([...generated].sort());
  });
});

describe("generateIcons", () => {
  it("names a component after its icon", () => {
    expect(toComponentName("arrow-down")).toBe("ArrowDownIcon");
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

  it("rejects a file with text between its elements", () => {
    expect(() =>
      renderIconComponent(
        "texty",
        '<svg viewBox="0 0 16 16"><g id="texty">A</g></svg>',
      ),
    ).toThrow("texty.svg holds text between its elements.");
  });

  it("respells attributes and styles for React", () => {
    const source = renderIconComponent(
      "sample",
      `<svg viewBox='0 0 16 16'>
        <g id="sample" clip-path="url(#clip)">
          <path fill-rule="evenodd" style="fill:currentColor;fill-rule:evenodd"/>
        </g>
        <clipPath id="clip"><rect width="16" height="16"/></clipPath>
      </svg>`,
    );
    expect(source).toContain("{(id) => (\n      <>");
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the generated source holds a template literal
    expect(source).toContain("<g clipPath={`url(#${id}-clip)`}>");
    expect(source).toContain(
      '<path fillRule="evenodd" style={{ fill: "currentColor", fillRule: "evenodd" }} />',
    );
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the generated source holds a template literal
    expect(source).toContain("<clipPath id={`${id}-clip`}>");
  });
});
