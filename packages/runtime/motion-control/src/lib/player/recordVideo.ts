import type { Sample } from "../video/index.js";
import { writeMp4 } from "../video/index.js";
import assertPresent from "./assertPresent.js";
import collectStyles from "./collectStyles.js";
import {
  H264_CODEC,
  KEY_EVERY,
  VIDEO_BITS_PER_PIXEL,
  VIDEO_FPS,
} from "./constants.js";
import drawMarkup from "./drawMarkup.js";
import drawScene from "./drawScene.js";
import type { Recordable, RecordOptions } from "./types.js";

/** An H.264 picture has an even width and height. */
const makeEven = (size: number): number => Math.ceil(size / 2) * 2;

/** The decoder's configuration as bytes, whichever kind of buffer the encoder gave it in. */
const readBytes = (source: AllowSharedBufferSource): Uint8Array =>
  ArrayBuffer.isView(source)
    ? new Uint8Array(
        source.buffer,
        source.byteOffset,
        source.byteLength,
      ).slice()
    : new Uint8Array(source).slice();

/**
 * Records a scene as an MP4 video: it shows the scene moment by moment, draws the figure each time, encodes the
 * pictures with the browser's own H.264 encoder, and writes them as one file.
 *
 * Every picture lasts as long, so the file plays in presentation software and video players as it does here.
 * The controls are left out of the picture, as in a GIF.
 *
 * @param player - The player of the scene, or anything that shows a scene's moments in an element. It is left
 * showing its last moment.
 * @param options - Pictures per second, thirty when left out; how many times faster than written the scene
 * plays; the size of the video, the element's own when left out, or a slide to set the scene on; and a way to
 * follow the progress.
 * @returns The bytes of the MP4 file.
 * @throws When the browser has no H.264 encoder for the size asked, or the encoder fails.
 * @note Impure: it changes what the player shows while it records.
 */
export default async function recordVideo(
  player: Recordable,
  options: RecordOptions = {},
): Promise<Uint8Array> {
  const fps = options.fps ?? VIDEO_FPS;
  const speed = options.speed ?? 1;
  const draw = options.draw ?? drawMarkup;
  const figure = player.root;
  const page = figure.ownerDocument;
  const first = drawScene(figure, options);
  const width = makeEven(first.width);
  const height = makeEven(first.height);
  const config: VideoEncoderConfig = {
    codec: H264_CODEC,
    width,
    height,
    bitrate: Math.round(width * height * fps * VIDEO_BITS_PER_PIXEL),
    framerate: fps,
    avc: { format: "avc" },
  };
  const supported =
    typeof VideoEncoder !== "undefined" &&
    (await VideoEncoder.isConfigSupported(config)).supported === true;
  if (!supported) {
    throw new Error(
      `motion: this browser cannot encode an MP4 video of ${width} by ${height}.`,
    );
  }
  const styles = collectStyles(page).join("\n");
  const root = Object.fromEntries(
    Array.from(page.documentElement.attributes, (attribute) => [
      attribute.name,
      attribute.value,
    ]),
  );
  const samples: Sample[] = [];
  let description: Uint8Array | undefined;
  let failure: DOMException | undefined;
  const encoder = new VideoEncoder({
    output: (chunk, metadata) => {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      samples.push({ data, key: chunk.type === "key" });
      const described = metadata?.decoderConfig?.description;
      if (described) description = readBytes(described);
    },
    error: (error) => {
      failure = error;
    },
  });
  encoder.configure(config);
  // A picture every so many milliseconds of the video, which is that many times as much of the scene.
  const step = 1000 / fps;
  const count = Math.max(1, Math.ceil(player.total / speed / step));
  figure.classList.add("mo-recording");
  try {
    for (let index = 0; index < count; index += 1) {
      player.poseAt(Math.min(player.total - 1, index * step * speed));
      const rgba = await draw({
        markup: drawScene(figure, options).markup,
        styles,
        width,
        height,
        root,
      });
      const frame = new VideoFrame(rgba, {
        format: "RGBA",
        codedWidth: width,
        codedHeight: height,
        timestamp: Math.round(index * step * 1000),
        duration: Math.round(step * 1000),
      });
      encoder.encode(frame, { keyFrame: index % (fps * KEY_EVERY) === 0 });
      frame.close();
      options.onProgress?.((index + 1) / count);
    }
    await encoder.flush();
  } finally {
    figure.classList.remove("mo-recording");
    encoder.close();
  }
  if (failure) throw failure;
  return writeMp4({
    width,
    height,
    fps,
    description: assertPresent(description, "the encoder's description"),
    samples,
  });
}
