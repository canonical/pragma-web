import fitSlide from "./fitSlide.js";
import type { Slide } from "./types.js";

const escapeText = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Sets a scene's markup on a slide: the slide at its size, its title over the stage and its caption under it,
 * and the scene centred on the stage, scaled to fill it.
 *
 * @param markup - The scene's markup, as `serializeElement` writes it.
 * @param slide - The slide's size, its mode, and its title and caption.
 * @param natural - The scene's own size, in pixels.
 * @param font - The font the page sets the scene in. A slide written to a file stands outside the page, so it is
 * given the page's font for its own title and caption.
 * @returns The slide's markup, well formed as XML.
 */
export default function wrapSlide(
  markup: string,
  slide: Slide,
  natural: { width: number; height: number },
  font?: string,
): string {
  const { scale, unit } = fitSlide(slide, natural);
  const title = slide.title
    ? `<p class="mo-slide-title">${escapeText(slide.title)}</p>`
    : "";
  const caption = slide.caption
    ? `<p class="mo-slide-caption">${escapeText(slide.caption)}</p>`
    : "";
  return `<div xmlns="http://www.w3.org/1999/xhtml" class="mo-slide mo-slide-${slide.mode ?? "framed"}" style="width: ${slide.width}px; height: ${slide.height}px; --mo-slide-unit: ${unit}px${font ? `; font-family: ${escapeText(font)}` : ""}">${title}<div class="mo-slide-stage"><div class="mo-slide-fit" style="transform: scale(${scale})">${markup}</div></div>${caption}</div>`;
}
