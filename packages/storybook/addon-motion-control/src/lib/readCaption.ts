import { describeMoment, type Strip } from "@canonical/motion-control/moment";
import type { Position } from "@canonical/motion-control/timeline";
import type { SceneReport } from "./types.js";

/** Where an aim lands when nothing is drawn: the caption needs no place. */
const NOWHERE = { x: 0, y: 0, width: 0, height: 0 };

/**
 * Reads the caption of a scene at one moment, as the scene's own figure words it under its screen: the frame
 * in view, the interaction while it happens, the chapter or the count of steps, and the caption's words.
 *
 * @param report - The scene, as the preview told of it: its timeline, its frames' codes and whether it plays
 * as cuts, when the figure names an interaction only while it happens.
 * @param position - The step in view, and how far into it.
 * @returns The caption, from the same description of the moment the figure draws.
 */
export default function readCaption(
  {
    timeline,
    codes,
    reduced,
  }: Pick<SceneReport, "timeline" | "codes" | "reduced">,
  { index, progress }: Position,
): Strip {
  return describeMoment(index, progress, {
    timeline,
    measure: () => NOWHERE,
    rightToLeft: false,
    scroll: { touch: "", wheel: "" },
    reduced,
    label: (name) => ({ code: codes[name] ?? "", name }),
  }).strip;
}
