import { resolveLabels } from "@canonical/dataviews-core/bindings";
import { machines } from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";
import spellFieldValue from "./spellFieldValue.js";

const names = resolveLabels(machines, {
  options: { status: { running: "Running" } },
});

describe("spellFieldValue", () => {
  it("shows an option by its label, and a number as itself", () => {
    expect(spellFieldValue("status", "running", names)).toBe("Running");
    expect(spellFieldValue("cores", 4, names)).toBe("4");
  });

  it("shows another primitive as itself, and nothing for the rest", () => {
    expect(spellFieldValue("status", true, names)).toBe("true");
    expect(spellFieldValue("status", undefined, names)).toBeNull();
  });
});
