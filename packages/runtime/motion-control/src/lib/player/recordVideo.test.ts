// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import readBoxes from "../../../testing/readBoxes.js";
import recordVideo from "./recordVideo.js";
import type { Drawing, Recordable } from "./types.js";

// The test browser has no video encoder. A stand-in takes the place of the browser's: it says which sizes it
// encodes, keeps what it is given, and answers each picture with a few bytes, the first with the description.
interface Encoded {
  timestamp: number;
  duration: number;
  keyFrame: boolean;
  size: string;
}
let encoded: Encoded[];
let configured: VideoEncoderConfig | undefined;
let closed: boolean;
let supported: boolean;
let fail: boolean;
let describeAs: "view" | "buffer";

class StandInFrame {
  constructor(
    readonly data: Uint8Array,
    readonly init: VideoFrameBufferInit,
  ) {}
  close(): void {}
}
class StandInEncoder {
  static async isConfigSupported(config: VideoEncoderConfig) {
    return { supported, config };
  }
  constructor(
    private readonly handlers: {
      output: EncodedVideoChunkOutputCallback;
      error: WebCodecsErrorCallback;
    },
  ) {}
  configure(config: VideoEncoderConfig): void {
    configured = config;
  }
  encode(frame: StandInFrame, options: { keyFrame: boolean }): void {
    const { timestamp, duration, codedWidth, codedHeight } = frame.init;
    encoded.push({
      timestamp,
      duration: duration as number,
      keyFrame: options.keyFrame,
      size: `${codedWidth}x${codedHeight}`,
    });
    const bytes = Uint8Array.from([0, 0, 0, 1, frame.data[0] as number]);
    const chunk = {
      byteLength: bytes.length,
      type: options.keyFrame ? "key" : "delta",
      copyTo: (into: Uint8Array) => into.set(bytes),
    } as unknown as EncodedVideoChunk;
    const description = Uint8Array.from([1, 100, 0, 52]);
    const first = encoded.length === 1;
    this.handlers.output(
      chunk,
      first
        ? {
            decoderConfig: {
              codec: "avc1.640034",
              description:
                describeAs === "view" ? description : description.buffer,
            },
          }
        : {},
    );
    if (fail) this.handlers.error(new DOMException("broken", "EncodingError"));
  }
  async flush(): Promise<void> {}
  close(): void {
    closed = true;
  }
}

let figure: HTMLElement;
const shades: number[] = [];
const draw = (drawing: Drawing): Promise<Uint8Array> => {
  shades.push(drawing.width);
  return Promise.resolve(
    Uint8Array.from({ length: drawing.width * drawing.height * 4 }, () => 7),
  );
};
const player = (total = 1000): Recordable & { posed: number[] } => {
  const posed: number[] = [];
  return { root: figure, total, posed, poseAt: (time) => posed.push(time) };
};

beforeEach(() => {
  encoded = [];
  configured = undefined;
  closed = false;
  supported = true;
  fail = false;
  describeAs = "view";
  shades.length = 0;
  vi.stubGlobal("VideoEncoder", StandInEncoder);
  vi.stubGlobal("VideoFrame", StandInFrame);
  document.body.innerHTML =
    '<figure class="motion-figure"><i>a</i><span class="mo-nav">nav</span></figure>';
  figure = document.querySelector("figure") as HTMLElement;
  vi.spyOn(figure, "getBoundingClientRect").mockReturnValue({
    width: 3,
    height: 2,
  } as DOMRect);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("recordVideo", () => {
  it("writes an MP4 file of the figure, at the figure's size made even, thirty pictures a second", async () => {
    const recorded = player(100);
    const bytes = await recordVideo(recorded, { draw });
    expect(readBoxes(bytes).map((box) => box.type)).toEqual([
      "ftyp",
      "moov",
      "mdat",
    ]);
    expect(configured).toMatchObject({
      codec: "avc1.640034",
      width: 4,
      height: 2,
      framerate: 30,
      avc: { format: "avc" },
    });
    expect(encoded).toHaveLength(3);
    expect(encoded.at(0)).toEqual({
      timestamp: 0,
      duration: 33333,
      keyFrame: true,
      size: "4x2",
    });
    expect(encoded.at(1)?.keyFrame).toBe(false);
    expect(closed).toBe(true);
  });
  it("records at the size, the rate and the speed asked, and says how far it is", async () => {
    const recorded = player(1000);
    const seen: number[] = [];
    await recordVideo(recorded, {
      draw,
      size: { width: 9, height: 5 },
      fps: 10,
      speed: 2,
      onProgress: (done) => seen.push(done),
    });
    // At twice the speed, a second of the scene is half a second of video: five pictures, a fifth of a second
    // of the scene apart.
    expect(recorded.posed).toEqual([0, 200, 400, 600, 800]);
    expect(encoded.map((picture) => picture.size)).toEqual(
      Array(5).fill("10x6"),
    );
    expect(encoded.map((picture) => picture.timestamp)).toEqual([
      0, 100000, 200000, 300000, 400000,
    ]);
    expect(seen).toEqual([0.2, 0.4, 0.6, 0.8, 1]);
  });
  it("starts a picture a player can begin from every two seconds", async () => {
    await recordVideo(player(5000), { draw, fps: 2 });
    expect(encoded.map((picture) => picture.keyFrame)).toEqual([
      true,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
      true,
      false,
    ]);
  });
  it("leaves the controls out, marks the figure while it records, and not after, and draws it in the page's theme", async () => {
    document.documentElement.setAttribute("data-theme", "dark");
    let marked = false;
    await recordVideo(player(30), {
      draw: (drawing) => {
        marked = figure.classList.contains("mo-recording");
        expect(drawing.markup).not.toContain("mo-nav");
        expect(drawing.root).toMatchObject({ "data-theme": "dark" });
        return draw(drawing);
      },
    });
    expect(marked).toBe(true);
    expect(figure.classList.contains("mo-recording")).toBe(false);
  });
  it("reads the encoder's description from a plain buffer too", async () => {
    describeAs = "buffer";
    const bytes = await recordVideo(player(30), { draw });
    expect(bytes.length).toBeGreaterThan(0);
  });
  it("says so when the browser cannot encode the size asked, or has no encoder", async () => {
    supported = false;
    await expect(recordVideo(player(), { draw })).rejects.toThrow(
      "motion: this browser cannot encode an MP4 video of 4 by 2.",
    );
    vi.stubGlobal("VideoEncoder", undefined);
    await expect(recordVideo(player(), { draw })).rejects.toThrow(
      "cannot encode",
    );
  });
  it("fails with the encoder's error, and lets go of the encoder and the figure", async () => {
    fail = true;
    await expect(recordVideo(player(30), { draw })).rejects.toThrow("broken");
    expect(closed).toBe(true);
    expect(figure.classList.contains("mo-recording")).toBe(false);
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
          getImageData: () => ({ data: new Uint8ClampedArray(32) }),
        }) as unknown as CanvasRenderingContext2D,
    );
    const bytes = await recordVideo(player(30));
    expect(bytes.length).toBeGreaterThan(0);
  });
});
