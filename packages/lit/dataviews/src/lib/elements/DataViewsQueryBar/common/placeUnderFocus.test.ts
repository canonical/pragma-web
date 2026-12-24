import { afterEach, describe, expect, it, vi } from "vitest";
import placeUnderFocus from "./placeUnderFocus.js";

const box = (top: number, bottom: number, left: number) =>
  ({ top, bottom, left }) as DOMRect;

describe("placeUnderFocus", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it("places the popover under the focused entry, and above it where there is no room below", () => {
    const entry = document.body.appendChild(document.createElement("input"));
    const popover = document.body.appendChild(document.createElement("div"));
    Object.defineProperty(popover, "offsetHeight", { value: 100 });
    entry.focus();
    const place = vi.spyOn(entry, "getBoundingClientRect");
    vi.stubGlobal("CSS", { supports: () => false });

    place.mockReturnValue(box(10, 30, 40));
    placeUnderFocus(popover);
    expect([popover.style.top, popover.style.left]).toEqual(["30px", "40px"]);

    place.mockReturnValue(box(innerHeight - 30, innerHeight - 10, 40));
    placeUnderFocus(popover);
    expect(popover.style.top).toBe(`${innerHeight - 130}px`);
  });
});
