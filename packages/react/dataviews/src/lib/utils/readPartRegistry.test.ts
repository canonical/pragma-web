import { describe, expect, it } from "vitest";
import readPartRegistry from "./readPartRegistry.js";

describe("readPartRegistry", () => {
  it("answers one registry, ungated", () => {
    expect(readPartRegistry()).toBe(readPartRegistry());
    expect(readPartRegistry().gate).toBeNull();
  });
});
