import checkStep from "./checkStep.js";
import { LIMITS } from "./constants.js";
import measureScene from "./measureScene.js";
import type { CheckResult, Scene } from "./types.js";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/**
 * Checks one scene: its name, its title, what it is about, each of its steps, and how long it lasts.
 *
 * @param scene - The scene, as read from a file: nothing about it is taken for granted.
 * @param position - Its place in the list, counted from one, to name it when it has no id.
 * @param frameNames - The names of the frames that exist, or nothing to leave names unchecked.
 * @returns What cannot be played, and what a reviewer would question.
 */
export default function checkScene(
  scene: unknown,
  position: number,
  frameNames?: ReadonlySet<string>,
): CheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!isRecord(scene)) {
    return { errors: [`scene #${position}: is not an object.`], warnings };
  }
  const where = `scene ${typeof scene.id === "string" && scene.id ? scene.id : `#${position}`}`;
  if (typeof scene.id !== "string" || !/^[a-z][a-z0-9-]*$/.test(scene.id)) {
    errors.push(
      `${where}: id must be lower-case letters, digits and hyphens, starting with a letter.`,
    );
  }
  if (!scene.title) errors.push(`${where}: has no title.`);
  if (
    scene.about != null &&
    !(isRecord(scene.about) && scene.about.kind && scene.about.name)
  ) {
    errors.push(`${where}: about needs a kind and a name.`);
  }
  const steps = scene.steps;
  if (!Array.isArray(steps) || steps.length === 0) {
    errors.push(`${where}: has no steps.`);
    return { errors, warnings };
  }
  if (!(isRecord(steps.at(0)) && (steps.at(0) as { frame?: unknown }).frame)) {
    errors.push(`${where}: the first step must show a frame.`);
  }
  steps.forEach((step, index) => {
    const found = checkStep(
      step,
      steps.at(index + 1),
      `${where}, step ${index + 1}`,
      frameNames,
    );
    errors.push(...found.errors);
    warnings.push(...found.warnings);
  });
  if (errors.length > 0) return { errors, warnings };
  if (!steps.some((step) => step.say)) {
    warnings.push(`${where}: has no captions.`);
  }
  const kind = scene.clip ? "clip" : "scene";
  const [shortest, longest] = LIMITS[kind];
  const duration = measureScene({ steps: steps as Scene["steps"] });
  if (duration < shortest || duration > longest) {
    warnings.push(
      `${where}: lasts about ${(duration / 1000).toFixed(1)} s; a ${kind} is meant to last ${shortest / 1000} to ${longest / 1000} s.`,
    );
  }
  if (scene.clip && !steps.some((step) => step.chapter)) {
    warnings.push(`${where}: a clip should name its chapters.`);
  }
  return { errors, warnings };
}
