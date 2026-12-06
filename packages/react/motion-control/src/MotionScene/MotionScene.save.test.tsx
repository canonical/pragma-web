import {
  recordGif,
  recordVideo,
  saveFile,
} from "@canonical/motion-control/dom";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { frames, PROFILE, REMOVE } from "../testing/fixtures.js";
import MotionScene from "./MotionScene.js";

// A recording draws to a canvas and a save presses a link, neither of which the test browser has. Both are
// tested where they are written; here they are stood in for, to see what the scene asks of them.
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

const mount = () =>
  render(
    <MotionScene scene={REMOVE} profile={PROFILE} autoPlay={false} lazy={false}>
      {frames}
    </MotionScene>,
  );
const more = (): HTMLElement => screen.getByRole("button", { name: "More" });
const save = (): void => {
  fireEvent.click(more());
  fireEvent.click(screen.getByRole("button", { name: "Download as GIF" }));
};

describe("MotionScene, saving a GIF", () => {
  it("records the figure moment by moment, says how far it is, and hands the reader the file", async () => {
    let finish: (bytes: Uint8Array) => void = () => {};
    vi.mocked(recordGif).mockImplementation(async (recorded, options) => {
      recorded.poseAt(recorded.total - 1);
      options?.onProgress?.(0.5);
      return new Promise((resolve) => {
        finish = resolve;
      });
    });
    mount();
    save();
    await waitFor(() => expect(more().textContent).toBe("50%"));
    expect(more().title).toBe("Recording");
    expect(vi.mocked(recordGif).mock.calls.at(0)?.at(0)?.loop).toBe(true);
    expect(document.querySelector(".mo-menu") as HTMLElement).toHaveProperty(
      "hidden",
      true,
    );
    const bytes = Uint8Array.from([71, 73, 70]);
    await act(async () => finish(bytes));
    expect(saveFile).toHaveBeenCalledWith(bytes, "remove.gif", "image/gif");
    expect(more().textContent).toBe("⋮");
    // The scene is back where it was before the recording.
    expect(document.querySelector(".mo-time")?.textContent).toBe("0.0 s");
  });
  it("gives the dots back and says why when the scene cannot be recorded", async () => {
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    const reason = new Error("no canvas");
    vi.mocked(recordGif).mockRejectedValue(reason);
    mount();
    save();
    await waitFor(() =>
      expect(said).toHaveBeenCalledWith(
        "motion: the scene could not be recorded.",
        reason,
      ),
    );
    expect(saveFile).not.toHaveBeenCalled();
    expect(more().textContent).toBe("⋮");
    said.mockRestore();
  });
});

describe("MotionScene, exporting a slide", () => {
  const openForm = (): void => {
    fireEvent.click(more());
    fireEvent.click(screen.getByRole("button", { name: "Export slide…" }));
  };
  it("opens the export form from the menu, and closes it", () => {
    mount();
    openForm();
    expect(screen.getByRole("dialog", { name: "Export slide" })).toBeDefined();
    expect((document.querySelector(".mo-menu") as HTMLElement).hidden).toBe(
      true,
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("records the scene as a video on the slide asked, at the speed asked, and hands over an MP4", async () => {
    const bytes = Uint8Array.from([0, 0, 0, 24]);
    vi.mocked(recordVideo).mockImplementation(async (recorded, options) => {
      recorded.poseAt(recorded.total - 1);
      options?.onProgress?.(1);
      return bytes;
    });
    mount();
    openForm();
    fireEvent.change(screen.getByLabelText("Speed"), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    await waitFor(() => expect(saveFile).toHaveBeenCalled());
    expect(saveFile).toHaveBeenCalledWith(bytes, "remove.mp4", "video/mp4");
    expect(vi.mocked(recordVideo).mock.calls.at(0)?.at(1)).toMatchObject({
      slide: { width: 3840, height: 2400, mode: "framed" },
      speed: 2,
      fps: 30,
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.querySelector(".mo-time")?.textContent).toBe("0.0 s");
  });
  it("hands over a GIF when one is asked for", async () => {
    vi.mocked(recordGif).mockResolvedValue(Uint8Array.from([71]));
    mount();
    openForm();
    fireEvent.change(screen.getByLabelText("File"), {
      target: { value: "gif" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    await waitFor(() =>
      expect(saveFile).toHaveBeenCalledWith(
        Uint8Array.from([71]),
        "remove.gif",
        "image/gif",
      ),
    );
  });
});
