import { describe, expect, it } from "vitest";
import rootContext from "./rootContext.js";

describe("rootContext", () => {
  it("is the one key a second copy of the package would ask by too", () => {
    expect(rootContext).toBe(Symbol.for("@canonical/dataviews-lit/root"));
  });
});
