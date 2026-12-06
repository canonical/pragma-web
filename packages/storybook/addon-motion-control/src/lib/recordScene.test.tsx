import {
  recordGif,
  recordVideo,
  saveFile,
} from "@canonical/motion-control/dom";
import { act, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TURN_ON } from "../testing/fixtures.js";
import renderScenes from "../testing/renderScenes.js";
import recordScene from "./recordScene.js";

// A recording draws to a canvas and a save presses a link, neither of which the test browser has. Both are
// tested where they are written; here they are stood in for, to see what the addon asks of them.
vi.mock("@canonical/motion-control/dom", async (load) => ({
  ...(await load<typeof import("@canonical/motion-control/dom")>()),
  recordGif: vi.fn(),
  recordVideo: vi.fn(),
  saveFile: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.mocked(recordGif).mockReset();
  vi.mocked(recordVideo).mockReset();
  vi.mocked(saveFile).mockReset();
});

const BYTES = new Uint8Array([1, 2, 3]);

describe("recordScene", () => {
  it("records the figure moment by moment as a GIF, says how far it is, saves the file and leaves the scene where it was", async () => {
    const { findMotion, container } = renderScenes(TURN_ON);
    vi.mocked(recordGif).mockImplementation(async (recorded, options) => {
      recorded.poseAt(recorded.total - 1);
      options?.onProgress?.(0.5);
      return BYTES;
    });
    const onProgress = vi.fn();
    await act(() =>
      recordScene(TURN_ON, findMotion(TURN_ON.id), "gif", { onProgress }),
    );
    const recorded = vi.mocked(recordGif).mock.calls.at(0)?.[0];
    expect(recorded?.root).toBe(container.querySelector("figure"));
    expect(recorded?.loop).toBe(true);
    expect(onProgress).toHaveBeenCalledWith(0.5);
    expect(saveFile).toHaveBeenCalledWith(BYTES, "turn-on.gif", "image/gif");
    expect(findMotion(TURN_ON.id).position).toEqual({ index: 0, progress: 0 });
  });
  it("records a video, and leaves the scene where it was when the recording fails", async () => {
    const { findMotion } = renderScenes(TURN_ON);
    vi.mocked(recordVideo).mockResolvedValueOnce(BYTES);
    await act(() => recordScene(TURN_ON, findMotion(TURN_ON.id), "mp4"));
    expect(saveFile).toHaveBeenCalledWith(BYTES, "turn-on.mp4", "video/mp4");
    vi.mocked(recordVideo).mockImplementationOnce(async (recorded) => {
      recorded.poseAt(1000);
      throw new Error("no encoder");
    });
    let failure: unknown;
    await act(() =>
      recordScene(TURN_ON, findMotion(TURN_ON.id), "mp4").catch(
        (error: unknown) => {
          failure = error;
        },
      ),
    );
    expect(failure).toEqual(new Error("no encoder"));
    expect(findMotion(TURN_ON.id).position).toEqual({ index: 0, progress: 0 });
  });
  it("records what holds the screen of a figure that is not a figure element", async () => {
    const { findMotion } = renderScenes(TURN_ON);
    const motion = findMotion(TURN_ON.id);
    const screen = motion.screenRef.current as HTMLDivElement;
    const holder = document.createElement("div");
    holder.append(screen);
    vi.mocked(recordGif).mockResolvedValueOnce(BYTES);
    await act(() => recordScene(TURN_ON, motion, "gif"));
    expect(vi.mocked(recordGif).mock.calls.at(0)?.[0]?.root).toBe(holder);
  });
  it("stops at the next moment once the reader cancels, saves nothing and leaves the scene where it was", async () => {
    const { findMotion } = renderScenes(TURN_ON);
    const controller = new AbortController();
    vi.mocked(recordGif).mockImplementationOnce(async (recorded) => {
      recorded.poseAt(500);
      controller.abort("cancel");
      recorded.poseAt(1000);
      return BYTES;
    });
    let failure: unknown;
    await act(() =>
      recordScene(TURN_ON, findMotion(TURN_ON.id), "gif", {
        signal: controller.signal,
      }).catch((error: unknown) => {
        failure = error;
      }),
    );
    expect(failure).toBe("cancel");
    expect(saveFile).not.toHaveBeenCalled();
    expect(findMotion(TURN_ON.id).position).toEqual({ index: 0, progress: 0 });
  });
  it("leaves alone a scene laid out again or gone, rather than put it back with what it was", async () => {
    for (const reason of ["relayout", "gone"]) {
      const { findMotion, unmount } = renderScenes(TURN_ON);
      const motion = { ...findMotion(TURN_ON.id), seek: vi.fn() };
      const controller = new AbortController();
      vi.mocked(recordGif).mockImplementationOnce(async (recorded) => {
        recorded.poseAt(500);
        controller.abort(reason);
        recorded.poseAt(1000);
        return BYTES;
      });
      await act(() =>
        recordScene(TURN_ON, motion, "gif", {
          signal: controller.signal,
        }).catch(() => {}),
      );
      // The one moment drawn before the stop, and nothing after it.
      expect(motion.seek.mock.calls).toEqual([[500]]);
      unmount();
    }
  });
  it("saves nothing when the signal is aborted as the last moment is drawn", async () => {
    const { findMotion } = renderScenes(TURN_ON);
    const controller = new AbortController();
    vi.mocked(recordGif).mockImplementationOnce(async () => {
      controller.abort();
      return BYTES;
    });
    await act(() =>
      recordScene(TURN_ON, findMotion(TURN_ON.id), "gif", {
        signal: controller.signal,
      }).catch(() => {}),
    );
    expect(saveFile).not.toHaveBeenCalled();
  });
});
