import type { Scene } from "@canonical/motion-control/cast";
import type { Strip } from "@canonical/motion-control/moment";
import type { ComponentProps } from "react";

interface OwnProps {
  /** The scene's cast, for what the scene is and what it is about. */
  scene: Pick<Scene, "clip" | "about">;
  /** The caption of the moment in view, as the scene's own figure words it. */
  caption: Strip;
  /** Whether the step in view waits for the reader to do it on the frame. */
  waiting?: boolean;
}

/** Props for the caption of the panel: its own, and every attribute a native `<div>` accepts. */
export type CaptionProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps>;
