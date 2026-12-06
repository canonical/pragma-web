import type { Scene } from "@canonical/motion-control/cast";
import { buildTimeline } from "@canonical/motion-control/timeline";
import type { SceneReport } from "../lib/types.js";

/**
 * Makes a scene's report as the preview would tell it, still at its start unless told otherwise.
 *
 * @param scene - The scene.
 * @param report - What differs from a scene still at its start.
 * @returns The report.
 */
export default function makeReport(
  scene: Scene,
  report: Partial<SceneReport> = {},
): SceneReport {
  return {
    scene,
    frames: ["settings.off", "S1", "settings.on", "S2"],
    timeline: buildTimeline(scene, () => ""),
    position: { index: 0, progress: 0 },
    time: 0,
    playing: false,
    speed: 1,
    loop: true,
    ...report,
  };
}
