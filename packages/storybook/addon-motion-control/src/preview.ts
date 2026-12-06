import type { ProjectAnnotations, Renderer } from "storybook/internal/types";
import { KEY_LAZY, KEY_REDUCED_MOTION } from "./constants.js";
import { withMotionControl } from "./lib/index.js";

/**
 * Storybook preview annotations: every story is wrapped in `withMotionControl`, and the toolbar's settings
 * start at their defaults, so registering the addon is the only setup a Storybook needs.
 */
const preview: ProjectAnnotations<Renderer> = {
  decorators: [withMotionControl],
  initialGlobals: {
    [KEY_REDUCED_MOTION]: "default",
    [KEY_LAZY]: "default",
  },
};

export default preview;
