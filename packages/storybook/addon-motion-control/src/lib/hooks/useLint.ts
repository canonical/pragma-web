import { useMemo } from "react";
import lintScenes from "../lintScenes.js";
import type { UseLintProps, UseLintResult } from "./types.js";

/**
 * Checks the casts of the story's scenes, again only when a cast, the frames beside it, its timeline or the
 * story's pose change.
 *
 * @param reports - The scenes of the story.
 * @returns What the check found.
 */
const useLint = (...[reports]: UseLintProps): UseLintResult => {
  const key = JSON.stringify(
    reports.map(({ scene, frames, timeline, pose }) => ({
      scene,
      frames,
      timeline,
      pose,
    })),
  );
  return useMemo(() => lintScenes(JSON.parse(key)), [key]);
};

export default useLint;
