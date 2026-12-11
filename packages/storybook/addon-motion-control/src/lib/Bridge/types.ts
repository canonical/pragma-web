import type { ReactNode } from "react";
import type { Channel } from "storybook/internal/channels";

/** Props for `Bridge`: the channel to the manager, the toolbar's setting, the story's pose, and the story. */
export interface BridgeProps {
  /** The Storybook channel between the story and the manager. */
  channel: Channel;
  /**
   * Whether every scene of the story plays as cuts, whatever its own props say; left to each scene and the
   * reader's system when left out.
   */
  reducedMotion?: boolean;
  /**
   * The moment every scene of the story is drawn at and held: `start`, `end` or a frame's name. The scenes
   * play when left out.
   */
  pose?: string;
  /** The story. */
  children: ReactNode;
}
