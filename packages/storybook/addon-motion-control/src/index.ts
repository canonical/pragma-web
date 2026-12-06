/**
 * A Storybook addon for `@canonical/motion-control` scenes. Its panel is the player of the scenes a story
 * shows: it names each scene and reads the caption of the step in view, plays, pauses, steps and scrubs it,
 * changes its speed and whether it loops, and records it as a GIF or a video. Its lint panel checks the story's
 * casts, and its toolbar sets reduced motion for every scene of the story. In the frame, a scene shows its
 * screen alone. Stories need nothing of their own: the addon's preview reaches the scenes through
 * `MotionProvider` from `@canonical/react-motion-control`.
 *
 * Registering the addon is its setup, so this entry holds types only: what a story may set, the
 * `motionControl` global and the `motionControl` parameter. The `./preview` entry holds the preview
 * annotations, for where they are not loaded for you, and `./manager` the panels and the toolbar.
 *
 * @module
 */

export type {
  MotionControlGlobals,
  MotionControlParameters,
} from "./lib/index.js";
