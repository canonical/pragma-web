import type { Scene } from "@canonical/motion-control/cast";
import { buildTimeline } from "@canonical/motion-control/timeline";
import type { SceneReport, SceneTick } from "../lib/types.js";

/**
 * Makes a scene's report as the preview would tell it, under the scene's own id unless told otherwise.
 *
 * @param scene - The scene.
 * @param report - What differs.
 * @returns The report.
 */
export default function makeReport(
  scene: Scene,
  report: Partial<SceneReport> = {},
): SceneReport {
  return {
    id: scene.id,
    scene,
    frames: ["settings.off", "S1", "settings.on", "S2"],
    codes: { "settings.off": "S1", "settings.on": "S2" },
    reduced: false,
    timeline: buildTimeline(scene, () => ""),
    ...report,
  };
}

/**
 * Makes a scene's tick as the preview would tell it, still at its start unless told otherwise.
 *
 * @param id - The id of the scene.
 * @param tick - What differs from a scene still at its start.
 * @returns The tick.
 */
export function makeTick(id: string, tick: Partial<SceneTick> = {}): SceneTick {
  return {
    id,
    position: { index: 0, progress: 0 },
    time: 0,
    playing: false,
    speed: 1,
    loop: true,
    ...tick,
  };
}
