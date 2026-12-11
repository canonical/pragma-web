import { describe, expect, it } from "vitest";
import createStandInPersistor from "./createStandInPersistor.js";

describe("createStandInPersistor", () => {
  it("reads nothing, saves, clears, and hears nobody by default", async () => {
    const store = createStandInPersistor();
    await expect(store.readPresentation("default")).resolves.toEqual({});
    await expect(store.patchPresentation("default", {})).resolves.toEqual({
      status: "saved",
    });
    await expect(store.clearPresentation("default")).resolves.toEqual({
      status: "saved",
    });
    expect(store.subscribe(() => {})()).toBeUndefined();
  });

  it("answers as an override says", async () => {
    const store = createStandInPersistor({
      patchPresentation: async () => ({ status: "missing" }),
    });
    await expect(store.patchPresentation("default", {})).resolves.toEqual({
      status: "missing",
    });
  });
});
