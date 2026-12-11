import { describe, expect, it } from "vitest";
import nameStep from "./nameStep.js";

describe("nameStep", () => {
  it("names a frame, an interaction and a pause", () => {
    expect(nameStep({ frame: "settings.on" })).toBe("settings.on");
    expect(nameStep({ do: "tap", on: ".switch" })).toBe("Tap");
    expect(nameStep({ do: "wait", ms: 400 })).toBe("Wait");
  });
});
