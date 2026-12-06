import { recordGif, saveFile } from "@canonical/motion-control/dom";
import { MotionScene } from "@canonical/react-motion-control";
import { act, cleanup, render, screen } from "@testing-library/react";
import { mockChannel } from "storybook/preview-api";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  EVENT_COMMAND,
  EVENT_RECORDING,
  EVENT_REQUEST,
  EVENT_SCENES,
  REPORT_INTERVAL,
} from "../../constants.js";
import { frames, TURN_OFF, TURN_ON } from "../../testing/fixtures.js";
import type { Command, SceneReport } from "../types.js";
import Bridge from "./Bridge.js";

// A recording draws to a canvas and a save presses a link, neither of which the test browser has.
vi.mock("@canonical/motion-control/dom", async (load) => ({
  ...(await load<typeof import("@canonical/motion-control/dom")>()),
  recordGif: vi.fn(),
  recordVideo: vi.fn(),
  saveFile: vi.fn(),
}));

let channel: ReturnType<typeof mockChannel>;
let told: SceneReport[][];
let recordings: unknown[];

/** Lets the bridge tell the manager what it gathered. */
const wait = (): void =>
  act(() => {
    vi.advanceTimersByTime(REPORT_INTERVAL);
  });
const readLast = (): SceneReport[] => told.at(-1) ?? [];
const ask = (command: Command): void =>
  act(() => {
    channel.emit(EVENT_COMMAND, command);
  });

const mount = (reducedMotion?: boolean) =>
  render(
    <Bridge channel={channel} lazy={false} reducedMotion={reducedMotion}>
      <MotionScene scene={TURN_ON} autoPlay={false}>
        {frames}
      </MotionScene>
      <MotionScene scene={TURN_OFF} autoPlay={false}>
        {frames}
      </MotionScene>
    </Bridge>,
  );

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  channel = mockChannel();
  told = [];
  recordings = [];
  channel.on(EVENT_SCENES, (reports: SceneReport[]) => told.push(reports));
  channel.on(EVENT_RECORDING, (recording: unknown) =>
    recordings.push(recording),
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.mocked(recordGif).mockReset();
  vi.mocked(saveFile).mockReset();
});

describe("Bridge", () => {
  it("tells the manager of every scene of the story, gathering the changes", () => {
    mount();
    expect(told).toEqual([]);
    wait();
    expect(told).toHaveLength(1);
    expect(readLast().map((report) => report.scene.id)).toEqual([
      "turn-on",
      "turn-off",
    ]);
  });
  it("tells the manager of a story without scenes, so it forgets the last story's", () => {
    render(<Bridge channel={channel}>No scene</Bridge>);
    wait();
    expect(told).toEqual([[]]);
  });
  it("tells the manager again when it asks", () => {
    mount();
    wait();
    act(() => {
      channel.emit(EVENT_REQUEST);
    });
    wait();
    expect(told).toHaveLength(2);
  });
  it("hands the scenes the toolbar's settings", () => {
    mount(true);
    expect(
      screen.getAllByText("Turning notifications on").length,
    ).toBeGreaterThan(0);
    wait();
    // Under reduced motion a frame comes in at full strength from its first moment.
    expect(
      document.querySelector<HTMLElement>("[data-frame]")?.style.opacity,
    ).toBe("1");
  });
  it("plays, pauses, changes the speed of, steps and seeks the scene the manager names", () => {
    mount();
    wait();
    ask({ id: "turn-on", type: "play" });
    wait();
    expect(readLast().at(0)?.playing).toBe(true);
    expect(readLast().at(1)?.playing).toBe(false);
    ask({ id: "turn-on", type: "pause" });
    ask({ id: "turn-on", type: "speed" });
    wait();
    expect(readLast().at(0)).toMatchObject({ playing: false, speed: 2 });
    ask({ id: "turn-on", type: "step", direction: 1 });
    wait();
    expect(readLast().at(0)?.position).toEqual({ index: 2, progress: 1 });
    ask({ id: "turn-on", type: "seek", time: 0 });
    wait();
    expect(readLast().at(0)?.position).toEqual({ index: 0, progress: 0 });
  });
  it("leaves alone a command for a scene the story does not have", () => {
    mount();
    wait();
    ask({ id: "elsewhere", type: "play" });
    wait();
    expect(readLast().every((report) => !report.playing)).toBe(true);
  });
  it("records a scene and tells the manager how far it is, then that it is done", async () => {
    vi.mocked(recordGif).mockImplementation(async (_recorded, options) => {
      options?.onProgress?.(0.5);
      return new Uint8Array();
    });
    mount();
    wait();
    ask({ id: "turn-on", type: "record", format: "gif" });
    await act(async () => {});
    expect(recordings).toEqual([
      { id: "turn-on", progress: 0.5 },
      { id: "turn-on", progress: 1 },
    ]);
  });
  it("tells the manager why a recording failed", async () => {
    vi.mocked(recordGif)
      .mockRejectedValueOnce(new Error("no canvas"))
      .mockRejectedValueOnce("stopped");
    mount();
    wait();
    ask({ id: "turn-on", type: "record", format: "gif" });
    await act(async () => {});
    ask({ id: "turn-on", type: "record", format: "gif" });
    await act(async () => {});
    expect(recordings).toEqual([
      { id: "turn-on", progress: 1, error: "no canvas" },
      { id: "turn-on", progress: 1, error: "stopped" },
    ]);
  });
  it("stops listening and telling once the story is gone", () => {
    const { unmount } = mount();
    unmount();
    wait();
    act(() => {
      channel.emit(EVENT_REQUEST);
    });
    wait();
    expect(told).toEqual([]);
  });
});
