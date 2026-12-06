import { checkCasts, formatReport } from "@canonical/motion-control/cast";
import type { SceneReport } from "./types.js";

/**
 * Checks the casts of a story's scenes against the frames the story puts on the page.
 *
 * @param reports - The scenes of the story, as the preview told of them.
 * @returns What the check found, as the lines the command-line checker prints: each warning, each error, then
 * one line that counts. Frame names are always checked, against every frame of every scene.
 */
export default function lintScenes(reports: SceneReport[]): string[] {
  const casts = reports.map((report) => report.scene);
  const frames = reports.flatMap((report) => report.frames);
  return formatReport(casts, checkCasts(casts, frames), true);
}
