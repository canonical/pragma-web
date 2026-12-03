import type { Scene } from "@canonical/motion-control/cast";
import type { ComponentProps, ReactNode } from "react";
import type { UseMotionOptions } from "../hooks/index.js";

interface OwnProps extends UseMotionOptions {
  /** The scene the slide shows. */
  scene: Scene;
  /** The slide's width, in pixels: a deck's slide is drawn at its full size. 3840 when left out. */
  width?: number;
  /** The slide's height, in pixels. 2400 when left out, a 16:10 slide at 4K. */
  height?: number;
  /**
   * What of the figure the slide shows. `framed`, when left out: the whole figure, with its title and caption.
   * `bare`: the screen alone, with the symbols over it.
   */
  mode?: "framed" | "bare";
  /** A line over the scene, in the slide's own type. */
  title?: string;
  /** A line under the scene, in the slide's own type. */
  caption?: string;
  /** The frames, each a `MotionScene.Frame` holding the application's components in one state. */
  children: ReactNode;
}

/** Props for `MotionSlide`: its own, and every attribute a native `<div>` accepts. */
export type MotionSlideProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps>;
