import {
  encodeGif,
  mergeStills,
  type Picture,
  quantizePictures,
} from "../gif/index.js";
import collectStyles from "./collectStyles.js";
import { GIF_FPS } from "./constants.js";
import drawMarkup from "./drawMarkup.js";
import drawScene from "./drawScene.js";
import type { Recordable, RecordOptions } from "./types.js";

/**
 * Records a scene as an animated GIF: it shows the scene moment by moment, draws the figure each time, and
 * writes the pictures as one file that plays again when it ends.
 *
 * The controls are left out of the picture, since nobody can press them there. A moment that looks exactly
 * like the one before it is not drawn again, only kept longer, so the seconds a frame is held cost one picture.
 *
 * @param player - The player of the scene. It is left showing its last moment.
 * @param options - The pictures per second, how many times faster than written the scene plays, the size of
 * the picture or a slide to set the scene on, and a way to follow the progress.
 * @returns The bytes of the GIF.
 * @note Impure: it changes what the player shows while it records.
 */
export default async function recordGif(
  player: Recordable,
  options: RecordOptions = {},
): Promise<Uint8Array> {
  const step = 1000 / (options.fps ?? GIF_FPS);
  // Each picture lasts a step of the file, which is that many times as much of the scene.
  const speed = options.speed ?? 1;
  const draw = options.draw ?? drawMarkup;
  const figure = player.root;
  const page = figure.ownerDocument;
  const styles = collectStyles(page).join("\n");
  const root = Object.fromEntries(
    Array.from(page.documentElement.attributes, (attribute) => [
      attribute.name,
      attribute.value,
    ]),
  );
  figure.classList.add("mo-recording");
  let pictures: Picture[] = [];
  let width = 0;
  let height = 0;
  let before = "";
  try {
    for (let time = 0; time < player.total; time += step * speed) {
      player.poseAt(time);
      const delay = Math.min(step, (player.total - time) / speed);
      const scene = drawScene(figure, options);
      const { markup } = scene;
      const last = pictures.at(-1);
      if (markup === before && last !== undefined) {
        last.delay += delay;
      } else {
        width ||= scene.width;
        height ||= scene.height;
        const rgba = await draw({ markup, styles, width, height, root });
        // Two moments can differ in markup and still look the same; such a pair is one picture too.
        const tail = mergeStills([...pictures.slice(-1), { rgba, delay }]);
        pictures = [...pictures.slice(0, -1), ...tail];
        before = markup;
      }
      options.onProgress?.(Math.min(1, (time + step * speed) / player.total));
    }
  } finally {
    figure.classList.remove("mo-recording");
  }
  return encodeGif(
    quantizePictures(pictures),
    width,
    height,
    options.loop ?? player.loop ?? true,
  );
}
