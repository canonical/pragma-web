import { describe, expect, it } from "vitest";
import createFiltersScene from "../../../testing/createFiltersScene.js";
import type { Facet } from "../result/index.js";
import presentPresence from "./presentPresence.js";

const owner = { field: "owner", kind: "presence" } as const;

describe("presentPresence", () => {
  it("is three choices named by the field, each with the encoder's value", () => {
    const { controls, acts } = presentPresence(createFiltersScene(owner));
    expect(controls).toMatchObject([
      {
        id: "owner:isSet",
        label: "owner",
        name: "owner__isSet",
        choices: [
          { label: "Any", value: "", checked: true, count: null },
          { label: "Has a value", value: "true", checked: false },
          { label: "Has no value", value: "false", checked: false },
        ],
      },
    ]);
    expect(acts.map((act) => act.kind === "set" && act.readOperands())).toEqual(
      [null, [true], [false]],
    );
    expect(acts.every((act) => act.kind === "set" && act.focus === null)).toBe(
      true,
    );
  });

  it("counts the records with a value, none where the facet lists none", () => {
    const scene = createFiltersScene(owner);
    const facet = (values: Extract<Facet, { kind: "values" }>["values"]) =>
      presentPresence({ ...scene, facet: { kind: "values", values } }).controls;
    expect(
      facet([{ value: true, count: { kind: "exact", value: 3 } }]),
    ).toMatchObject([
      { choices: [{ count: null }, { count: "3" }, { count: null }] },
    ]);
    expect(facet([])).toMatchObject([
      { choices: [{ count: null }, { count: "0" }, { count: null }] },
    ]);
  });

  it("lets a restriction the source no longer offers only be removed", () => {
    const { controls, acts } = presentPresence({
      ...createFiltersScene(owner, "owner__isSet=false"),
      offered: [],
      hasHref: false,
    });
    expect(controls).toMatchObject([
      {
        name: null,
        choices: [{ disabled: false }, { disabled: true }, { disabled: false }],
      },
    ]);
    expect(acts).toHaveLength(2);
  });

  it("stays while focus is inside, once nothing stands", () => {
    const scene = { ...createFiltersScene(owner), offered: [] };
    expect(presentPresence(scene).controls).toEqual([]);
    expect(presentPresence({ ...scene, isHeld: true }).controls).toHaveLength(
      1,
    );
  });
});
