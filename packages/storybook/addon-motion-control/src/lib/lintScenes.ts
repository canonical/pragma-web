import {
  checkScene,
  formatReport,
  type Scene,
} from "@canonical/motion-control/cast";
import type { SceneReport } from "./types.js";

/** What the check of a story's casts found. */
export interface Lint {
  /** The lines the command-line checker prints: each warning, each error, then one line that counts. */
  lines: string[];
  /** How many errors. */
  errors: number;
  /** How many warnings. */
  warnings: number;
}

/**
 * Checks the casts of a story's scenes, each against the frames its own figure puts on the page.
 *
 * Two uses of one cast, alike to the letter, are one cast: it is counted once, and a line both uses find is
 * printed once. Two different casts with one id are an error, as the command-line checker says.
 *
 * @param reports - The scenes of the story, as the preview told of them: each cast and the frames beside it.
 * @returns The lines, and how many errors and warnings they hold.
 */
export default function lintScenes(
  reports: Pick<SceneReport, "scene" | "frames">[],
): Lint {
  // A cast that crossed the channel is a copy, so casts are told apart by what they say.
  const unique = new Map<string, Scene>();
  for (const { scene } of reports) {
    unique.set(JSON.stringify(scene), scene);
  }
  const keys = [...unique.keys()];
  const casts = [...unique.values()];
  const errors = new Set<string>();
  const warnings = new Set<string>();
  for (const { scene, frames } of reports) {
    const position = keys.indexOf(JSON.stringify(scene)) + 1;
    const found = checkScene(scene, position, new Set(frames));
    for (const line of found.errors) errors.add(line);
    for (const line of found.warnings) warnings.add(line);
  }
  const ids = new Set<string>();
  for (const { id } of casts) {
    if (ids.has(id)) errors.add(`scene ${id}: this id is used twice.`);
    ids.add(id);
  }
  const result = { errors: [...errors], warnings: [...warnings] };
  return {
    lines: formatReport(casts, result, true),
    errors: result.errors.length,
    warnings: result.warnings.length,
  };
}
