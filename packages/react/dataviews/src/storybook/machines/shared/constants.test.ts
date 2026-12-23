import { describe, expect, it } from "vitest";
import { MACHINE_NOUN } from "./constants.js";

describe("MACHINE_NOUN", () => {
  it("names one machine and several", () => {
    expect(MACHINE_NOUN).toEqual({ singular: "machine", plural: "machines" });
  });
});
