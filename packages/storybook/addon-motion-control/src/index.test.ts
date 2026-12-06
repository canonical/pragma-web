import { describe, expect, it } from "vitest";
import * as surface from "./index.js";

describe("the package's surface", () => {
  it("offers the decorator, the events and the keys of the global and the parameter, and nothing else", () => {
    expect(Object.keys(surface).sort()).toEqual([
      "ADDON_ID",
      "EVENT_COMMAND",
      "EVENT_LISTEN",
      "EVENT_READY",
      "EVENT_RECORDING",
      "EVENT_RELEASE",
      "EVENT_SCENES",
      "EVENT_TICKS",
      "GLOBAL_KEY",
      "PARAM_KEY",
      "withMotionControl",
    ]);
  });
});
