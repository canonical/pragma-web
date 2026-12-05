import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GENERATED_NOTICE, OUTPUT_FILE } from "./constants.js";
import readModifierFamilies from "./readModifierFamilies.js";
import renderConstants from "./renderConstants.js";

describe("renderConstants", () => {
  it("keeps a family that fits the line width on one line", () => {
    expect(
      renderConstants([
        {
          name: "severity",
          iri: "ds:global.modifier_family.severity",
          values: ["information", "warning", "error"],
        },
      ]),
    ).toBe(
      `${GENERATED_NOTICE}
export const MODIFIER_FAMILIES = {
  /** @implements ds:global.modifier_family.severity */
  severity: ["information", "warning", "error"],
} as const;
`,
    );
  });

  it("puts each value on its own line when the family is too long", () => {
    expect(
      renderConstants([
        {
          name: "color_vision",
          iri: "ds:global.modifier_family.color_vision",
          values: [
            "typical",
            "protan",
            "deutan",
            "tritan",
            "achromat",
            "monochrome",
          ],
        },
      ]),
    ).toContain(`  color_vision: [
    "typical",
    "protan",
    "deutan",
    "tritan",
    "achromat",
    "monochrome",
  ],`);
  });

  it("matches the checked-in constants", () => {
    expect(readFileSync(OUTPUT_FILE, "utf8")).toBe(
      renderConstants(readModifierFamilies()),
    );
  });
});
