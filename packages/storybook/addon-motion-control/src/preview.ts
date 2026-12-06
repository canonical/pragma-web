import type { ProjectAnnotations, Renderer } from "storybook/internal/types";
import { GLOBAL_KEY } from "./constants.js";
import { withMotionControl } from "./lib/index.js";
import type { MotionGlobals } from "./lib/types.js";

/**
 * Storybook preview annotations: every story is wrapped in `withMotionControl`, and the toolbar's settings
 * start at their defaults, so registering the addon is the only setup a Storybook needs.
 */
const preview: ProjectAnnotations<Renderer> = {
  decorators: [withMotionControl],
  initialGlobals: {
    [GLOBAL_KEY]: {
      reducedMotion: "user",
      lazy: "scene",
    } satisfies MotionGlobals,
  },
};

export default preview;
