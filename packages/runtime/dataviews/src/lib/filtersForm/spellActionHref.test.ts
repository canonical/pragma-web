import { describe, expect, it } from "vitest";
import createFiltersScene from "../../../testing/createFiltersScene.js";
import spellActionHref from "./spellActionHref.js";

describe("spellActionHref", () => {
  const scene = createFiltersScene(
    { field: "cpu", kind: "number" },
    "cpu__gte=4&cpu__lte=8&page=3",
  );

  it("leads to the query the edit makes, from its first page", () => {
    expect(
      spellActionHref(scene, {
        remove: [{ field: "cpu", operator: "gte", nth: 0 }],
        add: [],
      }),
    ).toBe("/m?cpu__lte=8&page=1&size=50");
  });

  it("leads nowhere once scripts run", () => {
    expect(
      spellActionHref({ ...scene, isScripted: true }, { remove: [], add: [] }),
    ).toBeNull();
  });
});
