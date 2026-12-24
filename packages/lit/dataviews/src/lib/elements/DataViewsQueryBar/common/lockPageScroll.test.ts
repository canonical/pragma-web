import { describe, expect, it } from "vitest";
import lockPageScroll from "./lockPageScroll.js";

describe("lockPageScroll", () => {
  it("holds the page still with its scrollbar's room kept, and puts back what the page had", () => {
    const { style } = document.documentElement;
    style.overflow = "clip";

    const release = lockPageScroll(document);
    expect(style.overflow).toBe("hidden");
    expect(style.scrollbarGutter).toBe("stable");

    release();
    release();
    expect(style.overflow).toBe("clip");
    expect(style.scrollbarGutter ?? "").toBe("");
    style.overflow = "";
  });
});
