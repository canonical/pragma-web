import { describe, expect, it } from "vitest";
import { CLOSED_LIST, ENTRY_ID, IDLE_SESSION } from "./constants.js";

describe("the bar's constants", () => {
  it("starts with nothing typed, open or listed, the stop on the entry", () => {
    expect(IDLE_SESSION).toMatchObject({
      text: "",
      draft: null,
      activeItem: ENTRY_ID,
    });
    expect(CLOSED_LIST).toMatchObject({ at: null, highlighted: null });
    expect(Object.isFrozen(IDLE_SESSION)).toBe(true);
    expect(Object.isFrozen(CLOSED_LIST)).toBe(true);
  });
});
