import { describe, expect, it } from "vitest";
import { LINKS_COLLECTION } from "../../../testing/index.js";
import { resolveLabels } from "../labels/index.js";
import { createSchema } from "../schema/index.js";
import showOperand from "./showOperand.js";

const schema = createSchema([
  { field: "status", kind: "choices", options: ["ready", "failed"] },
  { field: "cores", kind: "number" },
]);
const names = resolveLabels(LINKS_COLLECTION, {
  options: { status: { ready: "Ready" } },
});

describe("showOperand", () => {
  it("shows an option by its label, else by its value", () => {
    expect(showOperand(schema.findField("status"), "ready", names, ".")).toBe(
      "Ready",
    );
    expect(showOperand(schema.findField("status"), "failed", names, ".")).toBe(
      "failed",
    );
  });

  it("spells any other operand as an Entry does", () => {
    expect(showOperand(schema.findField("cores"), 1.5, names, ",")).toBe("1,5");
  });
});
