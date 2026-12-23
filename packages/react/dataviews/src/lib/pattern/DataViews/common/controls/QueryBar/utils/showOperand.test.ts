import { createSchema } from "@canonical/dataviews-core";
import { resolveLabels } from "@canonical/dataviews-core/bindings";
import { describe, expect, it } from "vitest";
import { machines } from "../../../../../../../../testing/index.js";
import showOperand from "./showOperand.js";

const schema = createSchema([
  { field: "status", kind: "choices", options: ["running", "failed"] },
  { field: "cores", kind: "number" },
]);
const names = resolveLabels(machines, {
  options: { status: { running: "Running" } },
});

describe("showOperand", () => {
  it("shows an option by its label, else by its value", () => {
    expect(showOperand(schema.findField("status"), "running", names, ".")).toBe(
      "Running",
    );
    expect(showOperand(schema.findField("status"), "failed", names, ".")).toBe(
      "failed",
    );
  });

  it("spells any other operand as an Entry does", () => {
    expect(showOperand(schema.findField("cores"), 1.5, names, ",")).toBe("1,5");
  });
});
