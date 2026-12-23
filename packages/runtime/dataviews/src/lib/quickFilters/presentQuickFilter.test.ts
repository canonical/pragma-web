import { describe, expect, it } from "vitest";
import createFilterScene from "../../../testing/createFilterScene.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import presentQuickFilter from "./presentQuickFilter.js";

describe("presentQuickFilter", () => {
  const status = {
    field: "status",
    kind: "choices",
    options: ["failed", "ready"],
  } as const;

  it("says how much applies, in the arrangement asked for", () => {
    const scene = createFilterScene(status, "status=failed");
    const applied = { applied: 1, appliedLabel: "1 applied" };
    expect(presentQuickFilter(scene, "words").filter).toMatchObject({
      ...applied,
      arrangement: "words",
    });
    expect(presentQuickFilter(scene, "button").filter).toMatchObject({
      ...applied,
      arrangement: "button",
      panelId: "status:panel",
    });
  });

  it("gives each kind its own panel", () => {
    const listKeys = (definition: SchemaFieldDefinition) =>
      Object.keys(
        presentQuickFilter(createFilterScene(definition), "button").filter,
      );
    expect(listKeys(status)).toContain("options");
    expect(listKeys({ field: "a", kind: "presence" })).toContain("choices");
    expect(listKeys({ field: "a", kind: "date" })).toContain("inputs");
    const { appliedLabel, condition } = presentQuickFilter(
      createFilterScene(status),
      "button",
    ).filter;
    expect([appliedLabel, condition]).toEqual([null, null]);
  });
});
