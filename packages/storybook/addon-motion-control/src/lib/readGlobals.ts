import type { MotionGlobals } from "./types.js";

/**
 * Reads the toolbar's global as the settings a `MotionProvider` forces.
 *
 * @param globals - The global as Storybook holds it: a `MotionGlobals`, or nothing yet.
 * @returns `reducedMotion` true for `always` and false for `never`, `lazy` true for `near` and false for
 * `everywhere`, and nothing for a default, so each scene and the reader's system decide.
 */
export default function readGlobals(globals: unknown): {
  reducedMotion?: boolean;
  lazy?: boolean;
} {
  const { reducedMotion, lazy } = (globals ?? {}) as MotionGlobals;
  return {
    reducedMotion:
      reducedMotion === "always"
        ? true
        : reducedMotion === "never"
          ? false
          : undefined,
    lazy: lazy === "near" ? true : lazy === "everywhere" ? false : undefined,
  };
}
