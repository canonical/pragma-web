import type { Scene } from "@canonical/motion-control/cast";
import type { Shown, TitlePlace } from "@canonical/motion-control/dom";
import type { ComponentProps } from "react";
import type { UseMotionOptions } from "../hooks/index.js";

interface OwnProps extends UseMotionOptions {
  /** The scene to play: the frames to show, and the interactions that lead from one to the next. */
  scene: Scene;
  /**
   * Where the title stands. `above`, when left out: a bar over the screen. `below`: the first row of the panel
   * under the screen.
   */
  titlePlace?: TitlePlace;
  /**
   * What the figure shows beside its screen: the title's row, the caption's rows and the controls' row, whole
   * or part by part. As a `MotionProvider` round the scene says when left out, and everything without one; a
   * part that a provider which forces it hides is hidden whatever this says.
   */
  show?: Shown;
  /** The frames, each a `MotionScene.Frame` holding the application's components in one state. */
  children: React.ReactNode;
}

/** What the frames of a scene need to know of it: which of them is in view, and which the scene shows at all. */
export interface SceneFrames {
  /** The name of the frame in view. */
  current: string;
  /** The names of the frames the scene shows. A frame it never shows takes no room. */
  used: ReadonlySet<string>;
}

/** Props for `MotionScene`: its own, and every attribute a native `<figure>` accepts. */
export type MotionSceneProps = OwnProps &
  Omit<ComponentProps<"figure">, keyof OwnProps>;
