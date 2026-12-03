// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import decodeGif from "../../../testing/decodeGif.js";
import recordGif from "./recordGif.js";
import type { Drawing, Recordable } from "./types.js";

let figure: HTMLElement;
let drawn: Drawing[];
// What each moment looks like: a shade per text, so two moments with one text make one picture.
const shades: Record<string, number> = { a: 10, b: 200, c: 200 };
const draw = (drawing: Drawing): Promise<Uint8Array> => {
  drawn.push(drawing);
  const shade = shades[drawing.markup.match(/<i>(\w)<\/i>/)?.[1] ?? ""] ?? 0;
  return Promise.resolve(Uint8Array.from({ length: 2 * 1 * 4 }, () => shade));
};
// A scene of 500 ms whose figure reads a, a, b, c, c at 100 ms steps.
const player = (): Recordable => ({
  root: figure,
  total: 500,
  poseAt: (time) => {
    (figure.querySelector("i") as HTMLElement).textContent = "aabcc".charAt(
      Math.floor(time / 100),
    );
  },
});

beforeEach(() => {
  drawn = [];
  document.documentElement.setAttribute("data-theme", "dark");
  document.head.innerHTML = "<style>i { color: red; }</style>";
  document.body.innerHTML =
    '<figure class="motion-figure"><i></i><span class="mo-nav">bar</span></figure>';
  figure = document.querySelector("figure") as HTMLElement;
  vi.spyOn(figure, "getBoundingClientRect").mockReturnValue({
    width: 1.4,
    height: 1,
  } as DOMRect);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("recordGif", () => {
  it("writes a GIF the size of the figure, with one picture per look and the time each one stays", async () => {
    const read = decodeGif(await recordGif(player(), { draw }));
    expect(read.signature).toBe("GIF89a");
    expect([read.width, read.height]).toEqual([2, 1]);
    expect(read.loops).toBe(true);
    // a and a have one markup; b and c differ in markup but look the same; c and c have one markup.
    expect(read.pictures.map((one) => one.delay)).toEqual([200, 300]);
  });
  it("plays once when the scene does not loop, and as asked when the file is asked for", async () => {
    const once = { ...player(), loop: false };
    expect(decodeGif(await recordGif(once, { draw })).loops).toBe(false);
    expect(decodeGif(await recordGif(once, { draw, loop: true })).loops).toBe(
      true,
    );
    expect(
      decodeGif(await recordGif(player(), { draw, loop: false })).loops,
    ).toBe(false);
  });
  it("draws a moment only when its markup differs from the one before", async () => {
    await recordGif(player(), { draw });
    expect(drawn.map((one) => one.markup.match(/<i>(\w)<\/i>/)?.[1])).toEqual([
      "a",
      "b",
      "c",
    ]);
  });
  it("draws with the page's rules and the root's attributes, and without the controls", async () => {
    await recordGif(player(), { draw });
    const first = drawn.at(0);
    expect(first?.styles).toContain("color: red");
    expect(first?.root).toMatchObject({ "data-theme": "dark" });
    expect(first?.markup).not.toContain("mo-nav");
    expect([first?.width, first?.height]).toEqual([2, 1]);
  });
  it("marks the figure while it records, and not after, even when drawing fails", async () => {
    const marks: boolean[] = [];
    await recordGif(player(), {
      draw: (drawing) => {
        marks.push(figure.classList.contains("mo-recording"));
        return draw(drawing);
      },
    });
    expect(marks).toEqual([true, true, true]);
    expect(figure.classList.contains("mo-recording")).toBe(false);
    await expect(
      recordGif(player(), {
        draw: () => Promise.reject(new Error("no canvas")),
      }),
    ).rejects.toThrow("no canvas");
    expect(figure.classList.contains("mo-recording")).toBe(false);
  });
  it("says how far it is after each moment, and takes the pictures per second it is asked for", async () => {
    const seen: number[] = [];
    const read = decodeGif(
      await recordGif(player(), {
        draw,
        fps: 4,
        onProgress: (done) => seen.push(done),
      }),
    );
    expect(seen).toEqual([0.5, 1]);
    // At four a second the moments are 0 ms (a) and 250 ms (b): two pictures of 250 ms.
    expect(read.pictures.map((one) => one.delay)).toEqual([250, 250]);
  });
  it("plays the scene faster or slower when asked, and keeps each picture's time in the file", async () => {
    const read = decodeGif(await recordGif(player(), { draw, speed: 2 }));
    // At twice the speed the moments are 200 ms of the scene apart (a, b, c), each lasting 100 ms of the file,
    // and the last only the 50 ms that half its 100 ms of scene take; b and c look the same.
    expect(drawn.map((one) => one.markup.match(/<i>(\w)<\/i>/)?.[1])).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(read.pictures.map((one) => one.delay)).toEqual([100, 150]);
  });
  it("records at the size asked, whatever the figure measures", async () => {
    const read = decodeGif(
      await recordGif(player(), { draw, size: { width: 2, height: 1 } }),
    );
    expect([read.width, read.height]).toEqual([2, 1]);
    expect(drawn.at(0)?.width).toBe(2);
  });
  it("draws the browser's own way when given no other", async () => {
    vi.stubGlobal(
      "Image",
      class {
        src = "";
        decode(): Promise<void> {
          return Promise.resolve();
        }
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () =>
        ({
          fillRect() {},
          drawImage() {},
          getImageData: () => ({ data: new Uint8ClampedArray(8) }),
        }) as unknown as CanvasRenderingContext2D,
    );
    const read = decodeGif(await recordGif(player()));
    expect(read.pictures.map((one) => one.delay)).toEqual([500]);
  });
});
