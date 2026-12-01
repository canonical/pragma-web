// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import drawMarkup from "./drawMarkup.js";

let sources: string[];
let calls: string[];
let context: Record<string, unknown> | null;
const pixels = new Uint8ClampedArray([1, 2, 3, 255]);

beforeEach(() => {
  sources = [];
  calls = [];
  context = {
    fillStyle: "",
    fillRect: (...box: number[]) => calls.push(`fill ${box.join(",")}`),
    drawImage: (_image: unknown, ...box: number[]) =>
      calls.push(`draw ${box.join(",")}`),
    getImageData: (...box: number[]) => {
      calls.push(`read ${box.join(",")}`);
      return { data: pixels };
    },
  };
  vi.stubGlobal(
    "Image",
    class {
      set src(value: string) {
        sources.push(value);
      }
      decode(): Promise<void> {
        return Promise.resolve();
      }
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () => context as unknown as CanvasRenderingContext2D,
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const svgOf = (): string => {
  const source = sources.at(0) ?? "";
  return decodeURIComponent(source.slice(source.indexOf(",") + 1));
};

describe("drawMarkup", () => {
  it("sets the markup in an image with the page's rules beside it, at the size asked", async () => {
    await drawMarkup({
      markup: "<p>hi</p>",
      styles: "p { color: red; }",
      width: 30,
      height: 20,
    });
    expect(sources.at(0)).toMatch(/^data:image\/svg\+xml;charset=utf-8,/);
    expect(svgOf()).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="20"><style><![CDATA[p { color: red; }]]></style><foreignObject width="100%" height="100%"><p>hi</p></foreignObject></svg>',
    );
  });
  it("gives the image the root's attributes, so rules written against the root match", async () => {
    await drawMarkup({
      markup: "",
      styles: "",
      width: 1,
      height: 1,
      root: { "data-theme": "dark", title: 'a "b" <c> & d' },
    });
    expect(svgOf()).toContain(
      ' data-theme="dark" title="a &quot;b&quot; &lt;c> &amp; d">',
    );
  });
  it("keeps rules from ending the block they are written in", async () => {
    await drawMarkup({
      markup: "",
      styles: "a::after { content: ']]>'; }",
      width: 1,
      height: 1,
    });
    expect(svgOf()).toContain("content: ']] >';");
  });
  it("paints white first, draws the image over it, and reads the pixels back", async () => {
    const read = await drawMarkup({
      markup: "",
      styles: "",
      width: 30,
      height: 20,
    });
    expect(calls).toEqual([
      "fill 0,0,30,20",
      "draw 0,0,30,20",
      "read 0,0,30,20",
    ]);
    expect(context?.fillStyle).toBe("#fff");
    expect(read).toBe(pixels);
  });
  it("says so when the browser gives no canvas to draw on", async () => {
    context = null;
    await expect(
      drawMarkup({ markup: "", styles: "", width: 1, height: 1 }),
    ).rejects.toThrow("motion: this browser gives no canvas to draw on.");
  });
});
