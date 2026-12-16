import type { ProfileOptions, Scene } from "@canonical/motion-control";
import type { FrameProps } from "../Frame/types.js";

export interface MotionFrameProps extends FrameProps {
  /** A single scene. Defaults to an inline application/json script. */
  scene?: Scene;
  /** Optional device shells and hooks for custom interactions. */
  profile?: ProfileOptions;
  /** Start on entering view, unless the reader prefers reduced motion. */
  autoplay: boolean;
}
