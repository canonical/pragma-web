import type { Scene } from "@canonical/motion-control/cast";
import type { Words } from "@canonical/motion-control/dom";

/** Props for the title's row of a scene. */
export interface TitleProps {
  /** The scene. */
  scene: Scene;
  /** The words of the panel. */
  words: Words;
  /** Records the scene as a GIF and hands the reader the file. Gives how far it is, from 0 to 1. */
  onSave: (onProgress: (done: number) => void) => Promise<void>;
  /** Opens the form that exports the scene on a slide. */
  onExportSlide: () => void;
  /** Whether the scene starts again at its end. */
  loop: boolean;
  /** Turns starting again at the end on or off. */
  onLoop: (on: boolean) => void;
}
