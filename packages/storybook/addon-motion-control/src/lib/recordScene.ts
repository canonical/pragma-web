import type { Scene } from "@canonical/motion-control/cast";
import {
  assertPresent,
  recordGif,
  recordVideo,
  saveFile,
} from "@canonical/motion-control/dom";
import type { UseMotionResult } from "@canonical/react-motion-control";
import { flushSync } from "react-dom";
import readTime from "./readTime.js";
import type { RecordFormat, RecordStop } from "./types.js";

/**
 * Records a scene of the story, as its figure shows it, to a GIF or a video, and hands the file to the reader.
 * The scene pauses while it is recorded and is left where it was.
 *
 * @param scene - The scene's cast; its id names the file.
 * @param motion - The scene as `useMotion` plays it, laid out in time.
 * @param format - `gif` for an animated GIF, `mp4` for a video, which needs a browser with a video encoder.
 * @param options - `onProgress`, called with how much is recorded, from 0 to 1, and `signal`, which stops the
 * recording before its next moment and saves nothing. Aborted with the reason `cancel`, the scene is left where
 * it was; with any other `RecordStop`, it is left alone, since the scene it was is no more.
 * @returns Once the file is handed over. It fails with the signal's reason once the signal is aborted.
 * @note Impure: it moves the scene, draws it moment by moment and saves a file.
 */
export default async function recordScene(
  scene: Scene,
  motion: UseMotionResult,
  format: RecordFormat,
  {
    onProgress,
    signal,
  }: { onProgress?: (progress: number) => void; signal?: AbortSignal } = {},
): Promise<void> {
  const screen = assertPresent(motion.screenRef.current, "the screen");
  const timeline = assertPresent(motion.timeline, "the scene's timeline");
  // The figure round the screen is what a recording shows; a figure of another shape records what holds it.
  const root =
    screen.closest<HTMLElement>("figure") ??
    assertPresent(screen.parentElement, "what holds the screen");
  const before = readTime(timeline, motion.position);
  motion.pause();
  try {
    const record = format === "mp4" ? recordVideo : recordGif;
    const bytes = await record(
      {
        root,
        total: timeline.total,
        // Each moment has to be on the page before it is drawn; a cancelled recording draws no more of them.
        poseAt: (time) => {
          signal?.throwIfAborted();
          flushSync(() => motion.seek(time));
        },
        loop: motion.loop,
      },
      { onProgress },
    );
    signal?.throwIfAborted();
    saveFile(
      bytes,
      `${scene.id}.${format}`,
      format === "mp4" ? "video/mp4" : "image/gif",
    );
  } finally {
    if (!signal?.aborted || signal.reason === ("cancel" satisfies RecordStop)) {
      motion.seek(before);
    }
  }
}
