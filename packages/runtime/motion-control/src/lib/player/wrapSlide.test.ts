// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import wrapSlide from "./wrapSlide.js";

describe("wrapSlide", () => {
  it("sets the scene on a slide of its size, centred and scaled, in the slide's unit", () => {
    const markup = wrapSlide(
      "<figure>scene</figure>",
      { width: 3840, height: 2400 },
      { width: 342, height: 528 },
    );
    expect(markup).toBe(
      '<div xmlns="http://www.w3.org/1999/xhtml" class="mo-slide mo-slide-framed" style="width: 3840px; height: 2400px; --mo-slide-unit: 24px"><div class="mo-slide-stage"><div class="mo-slide-fit" style="transform: scale(4)"><figure>scene</figure></div></div></div>',
    );
  });
  it("puts a title over the stage and a caption under it, written as text", () => {
    const markup = wrapSlide(
      "<i/>",
      {
        width: 1000,
        height: 1000,
        mode: "bare",
        title: "Fix <b> & go",
        caption: "Under",
      },
      { width: 10, height: 10 },
    );
    expect(markup).toContain('class="mo-slide mo-slide-bare"');
    expect(markup).toMatch(
      /<p class="mo-slide-title">Fix &lt;b&gt; &amp; go<\/p><div class="mo-slide-stage">.*<\/div><p class="mo-slide-caption">Under<\/p><\/div>$/,
    );
    expect(() =>
      new DOMParser().parseFromString(markup, "application/xml"),
    ).not.toThrow();
  });
  it("sets the slide in the page's font, written as an attribute", () => {
    const markup = wrapSlide(
      "<i/>",
      { width: 100, height: 100 },
      { width: 1, height: 1 },
      '"Inter", sans-serif',
    );
    expect(markup).toContain(
      '--mo-slide-unit: 1px; font-family: &quot;Inter&quot;, sans-serif"',
    );
  });
});
