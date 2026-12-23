import { describe, expect, it } from "vitest";
import createFilterScene from "../../../testing/createFilterScene.js";
import presentInputs from "./presentInputs.js";

describe("presentInputs", () => {
  it("holds what applies until something else is typed", () => {
    const scene = createFilterScene(
      { field: "cores", kind: "number" },
      "cores__gte=1.5",
    );
    const { words, controls } = presentInputs(scene);
    expect(words).toMatchObject({
      hint: null,
      inputs: [
        { id: "cores:gte", value: "1.5", name: "cores__gte" },
        { id: "cores:lte", value: "" },
      ],
    });
    expect(controls.map(({ act }) => act.kind)).toEqual(["input", "input"]);
    const typed = { text: "x", readable: true, fault: "no" };
    const { words: edited } = presentInputs({
      ...scene,
      readTyped: (id) => (id === "cores:gte" ? typed : null),
    });
    expect(edited.inputs.at(0)).toMatchObject({ value: "x", fault: "no" });
  });

  it("offers a text one input for each operator", () => {
    const scene = createFilterScene({ field: "name", kind: "text" });
    expect(
      presentInputs(scene).words.inputs.map(({ operator }) => operator),
    ).toEqual(scene.offered);
  });
});
