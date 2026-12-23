import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";

describe("createQueryBarScope", () => {
  it("reads the presets of a field as they are, none by default", () => {
    const { scope } = createQueryBarParts();
    const preset = {
      label: "Many",
      resolve: () => ({ operator: "gte", operands: [9] }) as const,
    };
    scope.update({ presets: { cores: [preset] } });
    expect(scope.readPresets("cores")).toEqual([preset]);
    expect(scope.readPresets("name")).toEqual([]);
    scope.update({});
    expect(scope.readPresets("cores")).toHaveLength(1);
    scope.update({ presets: {} });
    expect(scope.readPresets("cores")).toEqual([]);
  });

  it("throws for the operators of a field the schema lacks", () => {
    const { scope } = createQueryBarParts();
    expect(scope.listOffered("status")).toEqual(["isAny", "isNone"]);
    expect(() => scope.listOffered("nope")).toThrow("field of the schema");
  });
});
