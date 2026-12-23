import { describe, expect, it } from "vitest";
import createFiltersScene from "../../../testing/createFiltersScene.js";
import presentField from "./presentField.js";

describe("presentField", () => {
  it("presents a field by its kind", () => {
    const kinds = (
      [
        { field: "status", kind: "choices", options: ["failed"] },
        { field: "owner", kind: "presence" },
        { field: "cpu", kind: "number" },
        { field: "updated", kind: "date" },
        { field: "name", kind: "text" },
      ] as const
    ).map((definition) =>
      presentField(createFiltersScene(definition)).controls.map(
        ({ kind }) => kind,
      ),
    );
    expect(kinds).toEqual([
      ["choices"],
      ["presence"],
      ["number", "number"],
      ["date", "date"],
      ["text"],
    ]);
  });
});
