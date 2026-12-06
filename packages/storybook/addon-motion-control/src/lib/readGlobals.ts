import type { MotionGlobals } from "./types.js";

/**
 * Reads the toolbar's globals as the settings a `MotionProvider` forces.
 *
 * @param globals - Storybook's globals, among which the toolbar's two, or nothing yet.
 * @returns `reducedMotion` true for `always` and false for `never`, `lazy` true for `near` and false for
 * `everywhere`, and nothing for a default, so each scene and the reader's system decide.
 */
export default function readGlobals(globals: MotionGlobals = {}): {
  reducedMotion?: boolean;
  lazy?: boolean;
} {
  const { motionReducedMotion, motionLazy } = globals;
  return {
    reducedMotion:
      motionReducedMotion === "always"
        ? true
        : motionReducedMotion === "never"
          ? false
          : undefined,
    lazy:
      motionLazy === "near"
        ? true
        : motionLazy === "everywhere"
          ? false
          : undefined,
  };
}
