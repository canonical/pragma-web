import {
  SLIDE_CAPTION_LINE,
  SLIDE_GAP,
  SLIDE_PADDING,
  SLIDE_TITLE_LINE,
} from "./constants.js";
import type { Slide } from "./types.js";

/** Where a scene sits on a slide: how much it is scaled, and the unit the slide's own type is set in. */
export interface SlideFit {
  /** How many times larger than drawn the scene shows, so it fills the slide's stage and is whole. */
  scale: number;
  /** A hundredth of the slide's height, in pixels: the unit its padding and type are measured in. */
  unit: number;
}

/**
 * Works out how large a scene shows on a slide: the slide's padding, title and caption are taken away from its
 * size, and the scene is scaled to fill what is left without being cut.
 *
 * The stylesheet lays the slide out in the same units, so a slide drawn on a page and one written to a file
 * agree.
 *
 * @param slide - The slide's size, and whether it has a title and a caption.
 * @param natural - The scene's own size, in pixels, as the page lays it out.
 * @returns The scale, and the slide's unit.
 */
export default function fitSlide(
  slide: Pick<Slide, "width" | "height" | "title" | "caption">,
  natural: { width: number; height: number },
): SlideFit {
  const unit = slide.height / 100;
  const padding = SLIDE_PADDING * unit;
  const title = slide.title ? (SLIDE_TITLE_LINE + SLIDE_GAP) * unit : 0;
  const caption = slide.caption ? (SLIDE_CAPTION_LINE + SLIDE_GAP) * unit : 0;
  const room = {
    width: slide.width - padding * 2,
    height: slide.height - padding * 2 - title - caption,
  };
  const scale =
    natural.width > 0 && natural.height > 0
      ? Math.min(room.width / natural.width, room.height / natural.height)
      : 1;
  return { scale, unit };
}
