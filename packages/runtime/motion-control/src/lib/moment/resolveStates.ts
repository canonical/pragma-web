import type { ActionStep, Step } from "../cast/index.js";
import {
  CLICK_PRESS,
  HOVER_ARRIVES,
  HOVER_LEAVES,
  PRESS_RELEASE,
  TAP_PRESS,
} from "./constants.js";
import type { States } from "./types.js";

const isAction = (step: Step | undefined): step is ActionStep =>
  step !== undefined && !("frame" in step);
const isMouse = (step: ActionStep): boolean =>
  step.do === "move" || step.do === "click" || step.do === "wheel";

/** How far the pointer of a mouse step is on its way to the step's target, from 0 to 1. */
const travelOf = (step: ActionStep, progress: number): number => {
  if (step.do === "move") return progress;
  if (step.do === "click") return Math.min(1, progress / CLICK_PRESS);
  return 1;
};

/** Whether a step that presses its target has pressed it yet, and whether it is still pressing. */
const pressOf = (
  step: ActionStep,
  progress: number,
): { pressed: boolean; held: boolean } => {
  if (step.do === "click" || step.do === "tap") {
    const from = step.do === "click" ? CLICK_PRESS : TAP_PRESS;
    return {
      pressed: progress > from,
      held: progress > from && progress < PRESS_RELEASE,
    };
  }
  const holds = step.do === "hold" || step.do === "slide" || step.do === "drag";
  return { pressed: step.do === "hold", held: holds };
};

/**
 * Works out which targets a page would show as hovered, pressed and focused at one moment of a scene, from the
 * steps alone.
 *
 * A browser decides these from a real pointer and a real keyboard, which a clip has not got. The rules here are
 * the browser's own, read off the steps: what the pointer rests on is hovered, what is being pressed is active,
 * focus goes to the last thing pressed or typed into and stays there, and a link that was clicked or tapped
 * has been visited from then on.
 *
 * @param steps - The steps of the scene.
 * @param index - The step in view.
 * @param progress - How far into that step, from 0 to 1.
 * @returns The selector of what is hovered and of what is pressed, and where the focus is.
 */
export default function resolveStates(
  steps: Step[],
  index: number,
  progress: number,
): States {
  const states: States = { visited: [] };
  const current = steps.at(index);
  // Hover: the pointer rests on the target of the last mouse step, and is on its way during one.
  const rested = steps
    .slice(0, index)
    .findLast(
      (earlier): earlier is ActionStep =>
        isAction(earlier) && isMouse(earlier) && earlier.on !== undefined,
    );
  if (isAction(current) && isMouse(current) && current.on !== undefined) {
    const travel = travelOf(current, progress);
    if (travel >= HOVER_ARRIVES) states.hover = current.on;
    else if (travel <= HOVER_LEAVES) states.hover = rested?.on;
  } else {
    states.hover = rested?.on;
  }
  // Active: only while the step in view presses its target.
  if (isAction(current) && pressOf(current, progress).held) {
    states.active = current.on;
  }
  // Focus: the last thing pressed or typed into, up to this moment.
  steps.slice(0, index + 1).forEach((step, at) => {
    if (!isAction(step)) {
      if (step.type) states.focus = { line: true };
      return;
    }
    if (step.do === "type") {
      states.focus = { line: true };
      return;
    }
    if (step.on === undefined) return;
    const reached = at < index ? 1 : progress;
    if (!pressOf(step, reached).pressed) return;
    states.focus = { on: step.on };
    // A hold opens a menu on a link; only a click or a tap follows it.
    if (step.do !== "hold") states.visited.push(step.on);
  });
  return states;
}
