import { describe, expect, it } from "vitest";
import extractContent from "./extractContent.js";

describe("extractContent", () => {
  it("returns the content of the svg root without comments", () => {
    expect(
      extractContent(
        "box",
        '<svg viewBox="0 0 16 16">\n  <!-- a box -->\n  <g id="box"><path d="M0 0"/></g>\n</svg>',
      ),
    ).toBe('<g id="box"><path d="M0 0"/></g>');
  });

  it("rejects a file without an svg root", () => {
    expect(() => extractContent("broken", "<g></g>")).toThrow(
      "broken.svg has no <svg> root.",
    );
  });

  it("rejects a file with another viewBox", () => {
    expect(() =>
      extractContent(
        "wide",
        '<svg viewBox="0 0 24 24"><g id="wide"></g></svg>',
      ),
    ).toThrow("wide.svg must use a 0 0 16 16 viewBox.");
  });

  it("rejects a file with text between its elements", () => {
    expect(() =>
      extractContent(
        "texty",
        '<svg viewBox="0 0 16 16"><g id="texty">A</g></svg>',
      ),
    ).toThrow("texty.svg holds text between its elements.");
  });
});
