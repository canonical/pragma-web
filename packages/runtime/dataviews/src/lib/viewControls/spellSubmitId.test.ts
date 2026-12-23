import { describe, expect, it } from "vitest";
import spellSubmitId from "./spellSubmitId.js";

describe("spellSubmitId", () => {
  it("differs from the id of the button that opens the dialog", () => {
    expect(spellSubmitId("rename")).toBe("submit-rename");
  });
});
