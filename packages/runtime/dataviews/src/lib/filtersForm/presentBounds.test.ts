import { describe, expect, it } from "vitest";
import createFiltersScene from "../../../testing/createFiltersScene.js";
import presentBounds from "./presentBounds.js";

describe("presentBounds", () => {
  it("types a number natively, within the schema's limits", () => {
    const scene = createFiltersScene({
      field: "cpu",
      kind: "number",
      min: 0,
      max: 64,
    });
    expect(presentBounds(scene).controls).toMatchObject([
      { id: "cpu:gte", kind: "number", type: "number", min: 0, max: 64 },
      { id: "cpu:lte", label: "cpu to" },
    ]);
    const open = createFiltersScene({ field: "cpu", kind: "number" });
    expect(presentBounds(open).controls).toMatchObject([
      { min: null, max: null, hint: null },
      {},
    ]);
  });

  it("types a number with units as text, and a date as a date", () => {
    const memory = createFiltersScene({
      field: "memory",
      kind: "number",
      units: { base: "MiB", display: [{ symbol: "MiB", factor: 1 }] },
    });
    expect(presentBounds(memory).controls.at(0)).toMatchObject({
      type: "text",
      label: "memory from (MiB)",
    });
    const updated = createFiltersScene({ field: "updated", kind: "date" });
    expect(presentBounds(updated).controls.at(0)).toMatchObject({
      type: "date",
      kind: "date",
    });
  });

  it("hints at the least and the greatest value a record holds", () => {
    const scene = createFiltersScene({ field: "cpu", kind: "number" });
    expect(
      presentBounds({ ...scene, facet: { kind: "range", min: 4, max: 32 } })
        .controls,
    ).toMatchObject([{ hint: "Lowest: 4" }, { hint: "Highest: 32" }]);
  });

  it("keeps a bound the source does not offer while it stands", () => {
    const scene = createFiltersScene(
      { field: "cpu", kind: "number" },
      "cpu__lte=8",
    );
    const { controls, acts } = presentBounds({ ...scene, offered: [] });
    expect(controls).toMatchObject([{ id: "cpu:lte", readOnly: true }]);
    expect(acts.at(-1)).toMatchObject({
      id: "cpu:lte:clear",
      focus: "filters",
    });
  });

  it("hands focus to the group where the field shows for this bound alone", () => {
    const scene = createFiltersScene(
      { field: "cpu", kind: "number" },
      "cpu__gte=8",
    );
    const readClear = (isShownByOne: boolean) =>
      presentBounds({ ...scene, isShownByOne }).acts.find(
        ({ id }) => id === "cpu:gte:clear",
      );
    expect(readClear(false)).toMatchObject({ focus: "cpu:gte" });
    expect(readClear(true)).toMatchObject({ focus: "filters" });
  });
});
