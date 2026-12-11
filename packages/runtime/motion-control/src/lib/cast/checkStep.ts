import { ACTIONS, MAX_CAPTION } from "./constants.js";
import type { CheckResult } from "./types.js";

/** The interactions that must name the element they act on to be worth showing. */
const AIMED = ["tap", "hold", "click", "slide"];

/** The interactions whose effect must be shown by the step that follows. */
/** The interactions a reader can do on a drawn frame, so a step of these kinds may wait for them. */
const PRACTISED = ["tap", "click", "hold"];

const CONSEQUENTIAL = [...AIMED, "key"];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isFraction = (value: unknown): boolean =>
  typeof value === "number" && value >= 0 && value <= 1;

/**
 * Checks one step of a scene.
 *
 * @param step - The step, as read from a file: nothing about it is taken for granted.
 * @param next - The step after it, if any.
 * @param where - How to name the step in a sentence, such as `scene add, step 2`.
 * @param frameNames - The names of the frames that exist, or nothing to leave names unchecked.
 * @returns What cannot be played, and what a reviewer would question.
 */
export default function checkStep(
  step: unknown,
  next: unknown,
  where: string,
  frameNames?: ReadonlySet<string>,
): CheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!isRecord(step) || !!step.frame === !!step.do) {
    errors.push(
      `${where}: a step shows a frame or does one interaction, not both and not neither.`,
    );
    return { errors, warnings };
  }
  if (typeof step.say === "string" && step.say.length > MAX_CAPTION) {
    warnings.push(
      `${where}: the caption is ${step.say.length} characters; keep it under ${MAX_CAPTION}.`,
    );
  }
  if (step.frame) {
    if (frameNames && !frameNames.has(String(step.frame))) {
      errors.push(`${where}: no frame is named ${step.frame}.`);
    }
    if (step.hold != null && !(Number(step.hold) >= 0)) {
      errors.push(`${where}: hold must be a number of milliseconds.`);
    }
    if (step.cut != null && step.cut !== "none") {
      errors.push(`${where}: a frame's cut is none, or left out.`);
    }
    return { errors, warnings };
  }
  const kind = String(step.do);
  if (!(ACTIONS as string[]).includes(kind)) {
    errors.push(
      `${where}: ${kind} is not an interaction. Use one of: ${ACTIONS.join(", ")}.`,
    );
    return { errors, warnings };
  }
  if (kind === "key" && !step.k) {
    errors.push(`${where}: a key step needs k, the name on the keycap.`);
  }
  if (step.to != null && step.to !== "start" && step.to !== "end") {
    errors.push(`${where}: a slide goes to start or to end.`);
  }
  if (step.depth != null && step.depth !== "short" && step.depth !== "deep") {
    errors.push(`${where}: a slide's depth is short or deep.`);
  }
  if (step.practice && !PRACTISED.includes(kind)) {
    errors.push(
      `${where}: only a tap, a click or a hold can wait for the reader to practise it.`,
    );
  }
  if (step.on != null && (typeof step.on !== "string" || !step.on.trim())) {
    errors.push(`${where}: on must be a CSS selector.`);
  }
  if (
    step.at != null &&
    !(
      Array.isArray(step.at) &&
      step.at.length === 2 &&
      step.at.every(isFraction)
    )
  ) {
    errors.push(`${where}: at is two fractions between 0 and 1.`);
  }
  if (AIMED.includes(kind) && !step.on) {
    warnings.push(
      `${where}: ${kind} has no target (on), so it lands in the middle of the screen.`,
    );
  }
  const shown = isRecord(next) && (!!next.frame || next.do === "key");
  if (CONSEQUENTIAL.includes(kind) && !shown) {
    warnings.push(
      `${where}: nothing shows what this ${kind} did. Follow it with a frame.`,
    );
  }
  return { errors, warnings };
}
