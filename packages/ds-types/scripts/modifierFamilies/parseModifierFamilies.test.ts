import { describe, expect, it } from "vitest";
import parseModifierFamilies from "./parseModifierFamilies.js";

const PREFIX = "@prefix ds: <https://ds.canonical.com/>.\n";

const family = (name: string, tier: string, modifiers: string[]) =>
  `${PREFIX}ds:${tier}.modifier_family.${name} a ds:ModifierFamily;
    ds:name "${name}";
    ds:tier ds:${tier};
    ds:hasModifier ${modifiers.map((modifier) => `ds:${tier}.modifier.${modifier}`).join(", ")}.`;

const modifier = (name: string, sort?: number) =>
  `${PREFIX}ds:global.modifier.${name} a ds:SemanticModifier;
    ds:name "${name}"${sort === undefined ? "" : `;\n    ds:sort ${sort}`}.`;

describe("parseModifierFamilies", () => {
  it("orders a family's values by ds:sort", () => {
    expect(
      parseModifierFamilies([
        family("lifecycle", "global", ["failed", "completed", "planned"]),
        modifier("failed", 4),
        modifier("completed", 3.5),
        modifier("planned", 1),
      ]),
    ).toEqual([
      {
        name: "lifecycle",
        iri: "ds:global.modifier_family.lifecycle",
        values: ["planned", "completed", "failed"],
      },
    ]);
  });

  it("keeps the listed order for values with no ds:sort, after the sorted ones", () => {
    expect(
      parseModifierFamilies([
        family("severity", "global", ["warning", "error", "information"]),
        modifier("information", 1),
      ]).at(0)?.values,
    ).toEqual(["information", "warning", "error"]);
  });

  it("keeps only the global tier, sorted by name", () => {
    expect(
      parseModifierFamilies([
        family("surface", "global", ["layer1"]),
        family("condition", "global_dataviews", ["match"]),
        family("color_vision", "global", ["typical"]),
      ]).map(({ name }) => name),
    ).toEqual(["color_vision", "surface"]);
  });
});
