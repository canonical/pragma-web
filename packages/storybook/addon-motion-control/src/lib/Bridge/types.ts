import type { Shown } from "@canonical/motion-control/dom";
import type { ReactNode } from "react";
import type { Channel } from "storybook/internal/channels";

/** Props for `Bridge`: the channel to the manager, the toolbar's settings, and the story. */
export interface BridgeProps {
  /** The Storybook channel between the story and the manager. */
  channel: Channel;
  /**
   * Whether every scene of the story plays as cuts, whatever its own props say; left to each scene and the
   * reader's system when left out.
   */
  reducedMotion?: boolean;
  /** Whether every scene of the story works only near the viewport, whatever its own props say; left to each scene when left out. */
  lazy?: boolean;
  /**
   * What every scene of the story hides beside its screen, whatever its own props say, as `MotionScene`'s `show`
   * says it; each scene shows what it says when left out.
   */
  show?: Shown;
  /** The story. */
  children: ReactNode;
}
