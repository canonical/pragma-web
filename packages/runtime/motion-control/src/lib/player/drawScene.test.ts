// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import drawScene from "./drawScene.js";

let figure: HTMLElement;
const sized = (element: Element, width: number, height: number): void => {
  Object.defineProperty(element, "offsetWidth", { value: width });
  Object.defineProperty(element, "offsetHeight", { value: height });
};

beforeEach(() => {
  document.body.style.fontFamily = "Inter, sans-serif";
  document.body.innerHTML =
    '<figure class="motion-figure"><div class="mo-meta mo-top">Title</div><div class="mo-stage"><div class="mo-screen">screen</div></div><figcaption class="mo-meta">caption<span class="mo-nav">nav</span></figcaption></figure>';
  figure = document.querySelector("figure") as HTMLElement;
  vi.spyOn(figure, "getBoundingClientRect").mockReturnValue({
    width: 341.2,
    height: 600,
  } as DOMRect);
  sized(figure, 342, 600);
  sized(figure.querySelector(".mo-stage") as Element, 340, 420);
});

describe("drawScene", () => {
  it("draws the figure without its controls, at its own size or the size asked", () => {
    const own = drawScene(figure, {});
    expect([own.width, own.height]).toEqual([342, 600]);
    expect(own.markup).toContain("caption");
    expect(own.markup).not.toContain("mo-nav");
    const asked = drawScene(figure, { size: { width: 100, height: 50 } });
    expect([asked.width, asked.height]).toEqual([100, 50]);
  });
  it("sets the whole figure on a framed slide, at the slide's size", () => {
    const drawn = drawScene(figure, {
      slide: { width: 1920, height: 1080 },
      size: { width: 1, height: 1 },
    });
    expect([drawn.width, drawn.height]).toEqual([1920, 1080]);
    expect(drawn.markup).toContain('class="mo-slide mo-slide-framed"');
    expect(drawn.markup).toContain("Title");
    expect(drawn.markup).toContain("caption");
    expect(drawn.markup).toContain("font-family");
  });
  it("sets the screen alone on a bare slide, with the figure round it copied empty", () => {
    const drawn = drawScene(figure, {
      slide: { width: 1920, height: 1080, mode: "bare" },
    });
    expect(drawn.markup).toContain("screen");
    expect(drawn.markup).not.toContain("Title");
    expect(drawn.markup).not.toContain("caption");
    // The stage is 340 by 420; 1080 less 12% padding is 950.4 of height, the tighter side.
    expect(drawn.markup).toContain(`scale(${950.4 / 420})`);
  });
  it("sets the whole figure on a bare slide when it has no stage", () => {
    figure.querySelector(".mo-stage")?.remove();
    const drawn = drawScene(figure, {
      slide: { width: 1920, height: 1080, mode: "bare" },
    });
    expect(drawn.markup).toContain("Title");
  });
});
