import { describe, expect, it } from "vitest";
import settingsContext from "./settingsContext.js";

describe("settingsContext", () => {
  it("is one key for every copy of the package on a page", () => {
    expect(settingsContext).toBe(
      Symbol.for("@canonical/dataviews-lit/settings"),
    );
  });
});
