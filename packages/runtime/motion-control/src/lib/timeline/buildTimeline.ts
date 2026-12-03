import {
  type FrameStep,
  measureStep,
  type Scene,
  type Step,
} from "../cast/index.js";
import type { Timeline } from "./types.js";

/**
 * Lays a scene out in time.
 *
 * How long typing lasts depends on the words typed, and the words a frame shows in its line are in the frame,
 * not in the scene. The caller says how to read them.
 *
 * @param scene - The scene. Its first step must show a frame.
 * @param readLine - Gives the words a frame shows in its line, by the frame's name; empty when it has none.
 * @returns The scene's steps with their durations, their starts, its keyframes and its chapters.
 * @throws When the scene has no steps or does not start on a frame.
 */
export default function buildTimeline(
  scene: Scene,
  readLine: (frameName: string) => string,
): Timeline {
  const steps = scene.steps;
  const first = steps.at(0);
  if (first === undefined || !("frame" in first)) {
    throw new Error(
      `motion: scene ${scene.id} must start with a step that shows a frame.`,
    );
  }
  let key: FrameStep = first;
  const chars = steps.map((step: Step) => {
    if ("frame" in step) {
      key = step;
      return step.type ? readLine(step.frame).length : 0;
    }
    if (step.do !== "type") return 0;
    return (step.text ?? readLine(key.frame)).length;
  });
  const durations = steps.map((step, index) =>
    measureStep(step, chars.at(index)),
  );
  const starts: number[] = [];
  let total = 0;
  for (const duration of durations) {
    starts.push(total);
    total += duration;
  }
  return {
    steps,
    chars,
    durations,
    starts,
    total,
    keyframes: steps.flatMap((step, index) => ("frame" in step ? [index] : [])),
    chapters: steps.flatMap((step, index) =>
      step.chapter ? [{ name: step.chapter, index }] : [],
    ),
    loop: scene.loop !== false,
  };
}
