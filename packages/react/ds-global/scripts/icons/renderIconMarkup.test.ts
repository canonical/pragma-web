import { describe, expect, it } from "vitest";
import renderIconMarkup from "./renderIconMarkup.js";

describe("renderIconMarkup", () => {
  it("renders the content for a symbol id, with closed elements", () => {
    expect(
      renderIconMarkup(
        "box",
        '<svg viewBox="0 0 16 16"><g id="box" clip-path="url(#clip)"><path d="M0 0"/></g><clipPath id="clip"/></svg>',
        "s1",
      ),
    ).toBe(
      '<g clip-path="url(#s1-clip)"><path d="M0 0"></path></g><clipPath id="s1-clip"></clipPath>',
    );
  });
});
