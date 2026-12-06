import { describe, expect, it } from "vitest";
import * as surface from "./index.js";

describe("the package's surface", () => {
  it("offers the decorator, the events and the globals' keys, and nothing else", () => {
    expect(Object.keys(surface).sort()).toEqual([
      "ADDON_ID",
      "EVENT_COMMAND",
      "EVENT_RECORDING",
      "EVENT_REQUEST",
      "EVENT_SCENES",
      "KEY_LAZY",
      "KEY_REDUCED_MOTION",
      "withMotionControl",
    ]);
  });
});
