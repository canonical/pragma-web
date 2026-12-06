import type { Step } from "@canonical/motion-control/cast";
import { describeAction } from "@canonical/motion-control/moment";

/**
 * Names a step of a scene as the panel lists it.
 *
 * @param step - The step.
 * @returns A frame's name, what an interaction is, or `Wait` for a pause.
 */
export default function nameStep(step: Step): string {
  return "frame" in step ? step.frame : describeAction(step) || "Wait";
}
