import type { ProjectAnnotations, Renderer } from "storybook/internal/types";
import { GLOBAL_KEY } from "./constants.js";
import { withMotionControl } from "./lib/index.js";

/**
 * Storybook preview annotations: every story is wrapped in the addon's decorator, and the addon's global starts
 * at its default, so registering the addon is the only setup a Storybook needs. Portable stories and Vitest,
 * which load no addon, hand this entry to `setProjectAnnotations`.
 */
const preview: ProjectAnnotations<Renderer> = {
  decorators: [withMotionControl],
  initialGlobals: {
    [GLOBAL_KEY]: { reducedMotion: "user" },
  },
};

export default preview;
