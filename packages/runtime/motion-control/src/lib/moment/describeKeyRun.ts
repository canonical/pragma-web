import type { ActionStep, Step } from "../cast/index.js";
import type { Timeline } from "../timeline/index.js";
import {
  KEY_AGE_FADE,
  KEY_DOWN,
  KEY_FAINTEST,
  KEY_LINGER,
  KEY_RUN_FADE,
  KEY_UP,
  KEYS_IN_RUN,
} from "./constants.js";
import takeSpan from "./takeSpan.js";
import type { KeyCap, Sprite } from "./types.js";

const isKey = (step: Step | undefined): step is ActionStep =>
  step !== undefined && !("frame" in step) && step.do === "key";

/**
 * Describes the run of named keys a sign shows at one moment: the keys pressed one after another up to now,
 * so that one pressed a moment ago can still be read while the next one comes.
 *
 * The newest key comes in as its step starts and stays; each earlier one is fainter by its age. The run fades
 * once a step that is not a key starts, or once no key has been pressed for a while, whichever comes first.
 *
 * @param timeline - The scene laid out in time.
 * @param index - The step in view.
 * @param elapsed - How far into it, in milliseconds.
 * @returns The run, or nothing when no key is shown.
 */
export default function describeKeyRun(
  timeline: Timeline,
  index: number,
  elapsed: number,
): Extract<Sprite, { kind: "keys" }> | undefined {
  const { steps, starts, durations } = timeline;
  const during = isKey(steps[index]);
  const newest = during ? index : index - 1;
  if (!isKey(steps[newest])) return undefined;
  let start = newest;
  while (start > 0 && isKey(steps[start - 1])) start -= 1;

  const now = (starts[index] as number) + elapsed;
  const pressedAt = (step: number): number =>
    (starts[step] as number) + (durations[step] as number) * KEY_DOWN;
  const progress = during ? elapsed / (durations[index] as number) : 1;
  // The last key of the run that has been pressed by now: the newest, or while it is still coming, the one before.
  const last = during && progress < KEY_DOWN ? newest - 1 : newest;
  const lingered =
    last < start
      ? 0
      : takeSpan(now - pressedAt(last), KEY_LINGER, KEY_LINGER + KEY_RUN_FADE);
  const ended = during ? 0 : takeSpan(elapsed, 0, KEY_RUN_FADE);
  const strength = 1 - Math.max(lingered, ended);
  if (strength <= 0) return undefined;

  const caps: KeyCap[] = [];
  for (
    let step = Math.max(start, newest - KEYS_IN_RUN + 1);
    step <= newest;
    step += 1
  ) {
    const age = newest - step;
    const coming = during && age === 0;
    const own = coming
      ? takeSpan(progress, 0, 0.15)
      : Math.max(KEY_FAINTEST, 1 - KEY_AGE_FADE * age);
    const key = steps[step] as ActionStep;
    caps.push({
      label: key.k ?? "",
      down: coming && progress > KEY_DOWN && progress < KEY_UP,
      opacity: own * strength,
    });
  }
  return { kind: "keys", caps };
}
