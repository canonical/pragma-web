import { createCollection } from "@canonical/dataviews-core";
import {
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import { machines } from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";
import speakClause from "./speakClause.js";

const schema = createCollection({
  identify: ({ id }: { readonly id: string }) => id,
  fields: [
    { field: "status", kind: "choices", options: ["ready", "deployed"] },
    { field: "cores", kind: "number" },
    { field: "owner", kind: "presence" },
  ],
}).schema;
const messages = resolveMessages();
const names = resolveLabels(machines);

/** A clause on a field, as far as it is chosen. */
const clause = (
  field: string,
  operator: "isAny" | "gte" | "isSet" | null,
  operands: readonly (string | number | boolean)[],
) => ({ kind: "predicate", origin: null, field, operator, operands }) as const;

describe("speakClause", () => {
  it("speaks a clause by its label, its operator's words and its values", () => {
    expect(
      speakClause(
        clause("status", "isAny", ["ready", "deployed"]),
        schema,
        names,
        messages,
      ),
    ).toBe("status is any of ready, deployed");
    expect(
      speakClause(clause("cores", "gte", [4]), schema, names, messages),
    ).toBe("cores at least 4");
  });

  it("speaks presence's value in its operator, and a draft by its field alone", () => {
    expect(
      speakClause(clause("owner", "isSet", [false]), schema, names, messages),
    ).toBe("owner has no value");
    expect(
      speakClause(clause("status", null, []), schema, names, messages),
    ).toBe("status");
  });

  it("speaks the search by its text", () => {
    expect(
      speakClause(
        { kind: "search", origin: { id: "search", ref: null }, text: "ex web" },
        schema,
        names,
        messages,
      ),
    ).toBe("Search for ex web");
  });
});
