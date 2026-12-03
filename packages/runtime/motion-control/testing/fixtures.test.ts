import { describe, expect, it } from "vitest";
import { checkCasts } from "../src/lib/index.js";
import { FRAMES, MOUSE_SCENE, PROFILE, TOUCH_SCENE } from "./fixtures.js";

describe("fixtures", () => {
  it("has scenes that are well formed, apart from the frame that is missing on purpose", () => {
    const found = checkCasts([TOUCH_SCENE, MOUSE_SCENE], Object.keys(FRAMES));
    expect(found.errors).toEqual([
      "scene touch, step 13: no frame is named nope.",
    ]);
  });
  it("keeps the heading in place only where there is one", () => {
    const list = {
      querySelector: (selector: string) => (selector === ".head" ? list : null),
    } as unknown as HTMLElement;
    const bare = { querySelector: () => null } as unknown as HTMLElement;
    expect(PROFILE.stick?.(list)).toEqual({ box: list, head: list });
    expect(PROFILE.stick?.(bare)).toBeUndefined();
  });
  it("lets a slide carry the row, or the element itself when it is in no row", () => {
    const row = {} as HTMLElement;
    const inRow = { closest: () => row } as unknown as HTMLElement;
    const loose = { closest: () => null } as unknown as HTMLElement;
    expect(PROFILE.slideTarget?.(inRow)).toBe(row);
    expect(PROFILE.slideTarget?.(loose)).toBe(loose);
  });
});
