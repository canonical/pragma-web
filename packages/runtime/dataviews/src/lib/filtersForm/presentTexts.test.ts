import { describe, expect, it } from "vitest";
import createFiltersScene from "../../../testing/createFiltersScene.js";
import presentTexts from "./presentTexts.js";

const name = { field: "name", kind: "text" } as const;

/** The field on a page whose scripts run, where how it matches is chosen. */
const createScriptedScene = (params = "") => ({
  ...createFiltersScene(name, params),
  isScripted: true,
});

describe("presentTexts", () => {
  it("starts on contains, among the operators offered", () => {
    const { controls } = presentTexts(createScriptedScene());
    expect(controls).toMatchObject([
      {
        id: "name:0",
        label: "name contains",
        match: {
          id: "name:0:match",
          label: "How name matches",
          current: "contains",
        },
      },
    ]);
  });

  it("starts on the operator chosen last, or the first offered without contains", () => {
    const scene = createScriptedScene();
    expect(
      presentTexts({ ...scene, match: "endsWith" }).controls,
    ).toMatchObject([{ match: { current: "endsWith" } }]);
    expect(
      presentTexts({
        ...scene,
        offered: ["startsWith", "endsWith"],
        match: "contains",
      }).controls,
    ).toMatchObject([{ match: { current: "startsWith" } }]);
  });

  it("has nothing to match by where one operator is offered, and no control where none is", () => {
    const scene = createScriptedScene();
    expect(
      presentTexts({ ...scene, offered: ["endsWith"] }).controls,
    ).toMatchObject([{ label: "name ends with", match: null }]);
    expect(presentTexts({ ...scene, offered: [] }).controls).toEqual([]);
  });

  it("offers no choice of how it matches until scripts run", () => {
    const { controls } = presentTexts(createFiltersScene(name));
    expect(controls).toMatchObject([{ label: "name contains", match: null }]);
  });

  it("draws one for each operator that stands, which the others cannot take", () => {
    const { controls, acts } = presentTexts(
      createScriptedScene("name__endsWith=01&name__contains=web"),
    );
    expect(controls).toMatchObject([
      { id: "name:0", label: "name contains", value: "web" },
      { id: "name:1", label: "name ends with", value: "01" },
    ]);
    const [first] = controls;
    expect(
      first?.kind === "text"
        ? first.match?.options.filter(({ disabled }) => disabled)
        : [],
    ).toMatchObject([{ operator: "endsWith" }]);
    // Another takes the place of one cleared.
    expect(acts.find(({ id }) => id === "name:0:clear")).toMatchObject({
      focus: "filters",
    });
  });

  it("keeps the last text's input as it is cleared, unless the field goes", () => {
    const scene = createScriptedScene("name__contains=web");
    const readFocus = (over: Partial<typeof scene>) =>
      presentTexts({ ...scene, ...over }).acts.find(
        ({ id }) => id === "name:0:clear",
      );
    expect(readFocus({})).toMatchObject({ focus: "name:0" });
    expect(readFocus({ isShownByOne: true })).toMatchObject({
      focus: "filters",
    });
    expect(readFocus({ offered: [] })).toMatchObject({ focus: "filters" });
  });
});
