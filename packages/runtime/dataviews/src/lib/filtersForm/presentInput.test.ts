import { describe, expect, it } from "vitest";
import createFiltersScene from "../../../testing/createFiltersScene.js";
import presentInput from "./presentInput.js";

const name = { field: "name", kind: "text" } as const;
const place = {
  id: "name:0",
  operator: "contains",
  leavesWhenCleared: false,
} as const;

describe("presentInput", () => {
  it("shows an empty input with nothing to clear", () => {
    const { shown, acts } = presentInput(createFiltersScene(name), place);
    expect(shown).toMatchObject({
      label: "name contains",
      name: "name__contains",
      value: "",
      readOnly: false,
      invalid: false,
      message: null,
      clear: null,
    });
    expect(acts).toMatchObject([{ id: "name:0", kind: "type" }]);
  });

  it("offers a Clear while its text applies, which hands focus to what stays", () => {
    const scene = createFiltersScene(name, "name__contains=web");
    const { shown, acts } = presentInput(scene, place);
    expect(shown).toMatchObject({
      value: "web",
      clear: { id: "name:0:clear", label: "Clear name contains" },
    });
    const clear = acts.at(1);
    expect(clear).toMatchObject({ kind: "set", focus: "name:0" });
    expect(clear?.kind === "set" && clear.readOperands()).toBeNull();
    expect(
      presentInput(scene, { ...place, leavesWhenCleared: true }).acts.at(1),
    ).toMatchObject({ focus: "filters" });
  });

  it("says why what is typed does not apply", () => {
    const scene = createFiltersScene({ field: "cpu", kind: "number", max: 8 });
    const bound = { ...place, id: "cpu:gte", operator: "gte" } as const;
    scene.findHandle("gte").edit("9");
    expect(presentInput(scene, bound).shown).toMatchObject({
      value: "9",
      invalid: true,
      message: "9 is above the maximum of 8.",
    });
    scene.findHandle("gte").edit("");
    expect(presentInput(scene, bound).shown).toMatchObject({
      invalid: false,
      message: "Enter a value to apply this restriction.",
    });
  });

  it("only reads what the source no longer offers, with no name without an address", () => {
    const scene = createFiltersScene(name, "name__contains=web");
    expect(
      presentInput({ ...scene, offered: [], hasHref: false }, place).shown,
    ).toMatchObject({ readOnly: true, name: null });
  });
});
