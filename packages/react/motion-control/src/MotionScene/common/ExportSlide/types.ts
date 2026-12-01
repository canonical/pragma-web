import type { Scene } from "@canonical/motion-control/cast";
import type { Slide } from "@canonical/motion-control/dom";

/** What a reader asks of an export: the slide, how fast the scene plays on it, and the file. */
export interface SlideExport {
  /** The slide's size, what of the figure it shows, and its title and caption. */
  slide: Slide;
  /** How many times faster than written the scene plays in the file. */
  speed: number;
  /** The file: an MP4 video, or an animated GIF. */
  format: "mp4" | "gif";
  /** Pictures per second. */
  fps: number;
}

/** Props for the form that exports a scene on a slide. */
export interface ExportSlideProps {
  /** The scene, whose title the slide's title starts from. */
  scene: Scene;
  /** Called when the reader closes the form without exporting, or once the file is handed over. */
  onClose: () => void;
  /** Records the scene as asked and hands the reader the file. Gives how far it is, from 0 to 1. */
  onExport: (
    asked: SlideExport,
    onProgress: (done: number) => void,
  ) => Promise<void>;
}
