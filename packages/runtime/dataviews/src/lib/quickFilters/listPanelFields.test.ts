import { describe, expect, it } from "vitest";
import createFilterScene from "../../../testing/createFilterScene.js";
import listPanelFields from "./listPanelFields.js";

describe("listPanelFields", () => {
  const cores = { field: "cores", kind: "number" } as const;

  it("carries the query less what the panel's controls submit", () => {
    const scene = createFilterScene(
      cores,
      "cores__gte=1&cores__gte__1=2&page=3&size=50",
    );
    const fields = listPanelFields(scene) ?? [];
    expect(fields.map(({ name, value }) => `${name}=${value}`)).toEqual([
      "page=1",
      "size=50",
      "cores__gte__1=2",
    ]);
  });

  it("carries nothing once scripts ran, or without an address", () => {
    const scene = createFilterScene(cores);
    expect(listPanelFields({ ...scene, isScripted: true })).toBeNull();
    expect(listPanelFields({ ...scene, hasHref: false })).toBeNull();
  });
});
