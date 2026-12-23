import { describe, expect, it } from "vitest";
import createFilterScene from "../../../testing/createFilterScene.js";
import presentPresence from "./presentPresence.js";

describe("presentPresence", () => {
  const owner = { field: "owner", kind: "presence" } as const;

  it("offers any, set and unset, the one that applies current", () => {
    const scene = createFilterScene(owner, "owner__isSet=false");
    const { words, controls } = presentPresence(scene);
    expect(words.choices).toMatchObject([
      { id: "owner:any", current: false, value: "" },
      { id: "owner:set", current: false, value: "true" },
      { id: "owner:unset", current: true, value: "false" },
    ]);
    expect(controls).toHaveLength(3);
  });

  it("says so where the source cannot ask", () => {
    const scene = createFilterScene(owner);
    expect(presentPresence({ ...scene, offered: [] })).toEqual({
      words: { kind: "presence", choices: [], emptyText: "No options" },
      controls: [],
    });
  });
});
