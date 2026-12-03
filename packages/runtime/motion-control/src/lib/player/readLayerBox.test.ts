// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import readLayerBox from "./readLayerBox.js";

const layer = (rect: Partial<DOMRect>, offsetWidth: number): HTMLElement => {
  const element = document.createElement("div");
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(rect as DOMRect);
  Object.defineProperty(element, "offsetWidth", { value: offsetWidth });
  return element;
};

describe("readLayerBox", () => {
  it("gives the layer's place on the page and its size, unscaled", () => {
    expect(
      readLayerBox(layer({ left: 10, top: 20, width: 300, height: 600 }, 300)),
    ).toEqual({ left: 10, top: 20, width: 300, height: 600, scale: 1 });
  });
  it("gives the size in the layer's own pixels when something round it scales it", () => {
    // Drawn three times as large: 900 of the page's pixels for 300 of its own.
    expect(
      readLayerBox(layer({ left: 0, top: 0, width: 900, height: 1800 }, 300)),
    ).toEqual({ left: 0, top: 0, width: 300, height: 600, scale: 3 });
  });
  it("takes a layer with no size of its own yet as unscaled", () => {
    expect(
      readLayerBox(layer({ left: 1, top: 2, width: 0, height: 0 }, 0)).scale,
    ).toBe(1);
  });
});
