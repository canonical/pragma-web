import { RECORDING_OMITS, SLIDE_BARE } from "./constants.js";
import serializeElement from "./serializeElement.js";
import type { Slide } from "./types.js";
import wrapSlide from "./wrapSlide.js";

/** What a recorder draws for one moment: the markup, and the size it is drawn at. */
export interface SceneDrawing {
  markup: string;
  width: number;
  height: number;
}

/**
 * Writes what a recorder draws of a figure at one moment: the figure without its controls, or, for a slide, the
 * figure or its screen set on the slide.
 *
 * @param figure - The figure, showing the moment.
 * @param options - The slide to set it on, and the size asked, when there are.
 * @returns The markup, and the size to draw it at: the slide's, the size asked, or the figure's own.
 */
export default function drawScene(
  figure: HTMLElement,
  options: { slide?: Slide; size?: { width: number; height: number } },
): SceneDrawing {
  const { slide } = options;
  if (slide === undefined) {
    const box = figure.getBoundingClientRect();
    return {
      markup: serializeElement(figure, RECORDING_OMITS),
      width: options.size?.width ?? Math.ceil(box.width),
      height: options.size?.height ?? Math.ceil(box.height),
    };
  }
  // A bare slide shows the screen alone: the figure round it is copied empty, so its frame is gone too.
  const shown =
    slide.mode === "bare"
      ? (figure.querySelector<HTMLElement>(SLIDE_BARE) ?? figure)
      : figure;
  return {
    markup: wrapSlide(
      serializeElement(shown, RECORDING_OMITS),
      slide,
      { width: shown.offsetWidth, height: shown.offsetHeight },
      getComputedStyle(figure).fontFamily,
    ),
    width: slide.width,
    height: slide.height,
  };
}
