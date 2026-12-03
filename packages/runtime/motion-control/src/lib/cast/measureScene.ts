import measureStep from "./measureStep.js";
import type { Scene } from "./types.js";

/**
 * Says how long a scene lasts, in milliseconds, as the sum of its steps.
 *
 * @param scene - The scene.
 * @returns The duration. Typing whose words come from a frame is counted at the usual length of a line.
 */
export default function measureScene(scene: Pick<Scene, "steps">): number {
  return scene.steps.reduce((sum, step) => sum + measureStep(step), 0);
}
